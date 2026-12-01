import {
  buildMatchingRows,
  formatAvailability,
  hasAssignment,
} from "./MatchingData";
import type {
  MatchingProfile,
  MatchingRow,
} from "./MatchingData";

export interface SharedRow extends MatchingRow {
  sharedTopics: string[];
  topicKeys: string[];
  sharedSlots: string[];
}

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ");

const ignoredWords = new Set(
  (`a an the and or but if then than as at by for from in into of on onto to with
    without i me my mine we us our ours you your yours he him his she her hers
    they them their theirs it its this that these those am is are was were be
    been being have has had do does did can could will would should may might
    because about also very really just some any all more most much many such
    want wants wanted like likes love loves enjoy enjoys interested interest
    interests hobby hobbies not none listed provided`).split(/\s+/)
);

function displayWord(word: string): string {
  if (word === word.toUpperCase() && word.length <= 5) {
    return word;
  }

  return (
    word.charAt(0).toLocaleUpperCase() +
    word.slice(1).toLocaleLowerCase()
  );
}

function readTopics(
  profile: MatchingProfile
): Map<string, string> {
  const topics = new Map<string, string>();

  for (const field of [profile.interest, profile.hobbies]) {
    const parts = field.split(
      /[,.;!?\n|]+|\s+(?:and|&)\s+/i
    );

    for (const part of parts) {
      const words =
        part.match(/[\p{L}\p{N}]+(?:[+#]+)?/gu) ?? [];

      for (let start = 0; start < words.length; start++) {
        for (let length = 1; length <= 3; length++) {
          const phrase = words.slice(start, start + length);

          if (phrase.length !== length) break;

          if (
            phrase.some(
              (word) =>
                word.length < 2 ||
                ignoredWords.has(normalize(word))
            )
          ) {
            continue;
          }

          const key = normalize(phrase.join(" "));

          if (!topics.has(key)) {
            topics.set(
              key,
              phrase.map(displayWord).join(" ")
            );
          }
        }
      }
    }
  }

  return topics;
}

function sharedTopics(
  mentor: Map<string, string>,
  mentee: Map<string, string>
): { labels: string[]; keys: string[] } {
  const keys = [...mentor.keys()].filter((key) =>
    mentee.has(key)
  );

  // Display "Board Games" once rather than also
  // displaying "Board" and "Games".
  const labels = keys
    .filter(
      (key) =>
        !keys.some(
          (other) =>
            other !== key &&
            ` ${other} `.includes(` ${key} `)
        )
    )
    .map((key) => mentor.get(key) ?? key)
    .sort((a, b) => a.localeCompare(b));

  return { labels, keys };
}

export function buildSharedRows(
  profiles: MatchingProfile[],
  includeSuggestions = false
): SharedRow[] {
  const topics = new Map(
    profiles.map((profile) => [
      profile.id,
      readTopics(profile),
    ])
  );

  const slots = new Map(
    profiles.map((profile) => [
      profile.id,
      new Map(
        profile.availability.map((slot) => [
          normalize(slot),
          slot.trim(),
        ])
      ),
    ])
  );

  function compare(row: MatchingRow): SharedRow {
    const mentor = row.mentor;
    const mentee = row.mentee;

    if (!mentor || !mentee) {
      return {
        ...row,
        sharedTopics: [],
        topicKeys: [],
        sharedSlots: [],
      };
    }

    const common = sharedTopics(
      topics.get(mentor.id) ?? new Map<string, string>(),
      topics.get(mentee.id) ?? new Map<string, string>()
    );

    const menteeSlots =
      slots.get(mentee.id) ?? new Map<string, string>();

    const commonSlots = [
      ...(slots.get(mentor.id) ??
        new Map<string, string>()),
    ]
      .filter(([key]) => menteeSlots.has(key))
      .map(([, value]) => value);

    return {
      ...row,
      sharedTopics: common.labels,
      topicKeys: common.keys,
      sharedSlots: commonSlots,
      interests: common.labels.join(", ") || "None listed",
      availability: formatAvailability(commonSlots),
    };
  }

  const savedRows = buildMatchingRows(profiles).map(compare);

  if (!includeSuggestions) {
    return savedRows;
  }

  const rows = savedRows.filter((row) => row.matched);

  const mentors = profiles.filter(
    (profile) =>
      profile.role === "mentor" &&
      !hasAssignment(profile)
  );

  const mentees = profiles.filter(
    (profile) =>
      profile.role === "mentee" &&
      !hasAssignment(profile)
  );

  for (const mentor of mentors) {
    for (const mentee of mentees) {
      rows.push(
        compare({
          id: `suggestion:${encodeURIComponent(
            mentor.id
          )}:${encodeURIComponent(mentee.id)}`,
          mentor,
          mentee,
          matched: false,
          needsReview: false,
          interests: "None listed",
          availability: "None listed",
        })
      );
    }
  }

  const score = (row: SharedRow) =>
    row.sharedTopics.length * 2 +
    row.sharedSlots.length * 3;

  return rows.sort(
    (a, b) =>
      Number(b.matched) - Number(a.matched) ||
      score(b) - score(a) ||
      (a.mentor?.name ?? "").localeCompare(
        b.mentor?.name ?? ""
      ) ||
      (a.mentee?.name ?? "").localeCompare(
        b.mentee?.name ?? ""
      ) ||
      a.id.localeCompare(b.id)
  );
}

export function getSharedInterestOptions(
  rows: SharedRow[]
): string[] {
  const values = new Map<string, string>();

  for (const row of rows) {
    for (const topic of row.sharedTopics) {
      if (!values.has(normalize(topic))) {
        values.set(normalize(topic), topic);
      }
    }
  }

  return [...values.values()].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function getSharedAvailabilityOptions(
  rows: SharedRow[]
): string[] {
  const values = new Map<string, string>();

  for (const row of rows) {
    for (const slot of row.sharedSlots) {
      if (!values.has(normalize(slot))) {
        values.set(normalize(slot), slot);
      }
    }
  }

  return [...values.values()].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function filterSharedRows(
  rows: SharedRow[],
  search: string,
  matchedOnly: boolean,
  interestFilter = "all",
  availabilityFilter = "all",
  sharedInterestsOnly = false,
  sharedAvailabilityOnly = false
): SharedRow[] {
  const searchKey = normalize(search);
  const interestKey = normalize(interestFilter);
  const availabilityKey = normalize(availabilityFilter);

  return rows.filter((row) => {
    if (matchedOnly && !row.matched) return false;

    if (
      sharedInterestsOnly &&
      row.sharedTopics.length === 0
    ) {
      return false;
    }

    if (
      sharedAvailabilityOnly &&
      row.sharedSlots.length === 0
    ) {
      return false;
    }

    if (
      interestFilter !== "all" &&
      !row.topicKeys.includes(interestKey)
    ) {
      return false;
    }

    if (
      availabilityFilter !== "all" &&
      !row.sharedSlots.some(
        (slot) => normalize(slot) === availabilityKey
      )
    ) {
      return false;
    }

    return [
      row.mentor?.searchText,
      row.mentor?.hobbies,
      row.mentee?.searchText,
      row.mentee?.hobbies,
      row.interests,
      row.availability,
    ].some((value) =>
      normalize(value ?? "").includes(searchKey)
    );
  });
}