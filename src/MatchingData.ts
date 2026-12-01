import {
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from "firebase/firestore";
import { auth, db } from "./firebaseConfig";

export interface MatchingProfile {
  id: string;
  name: string;
  email: string;
  role: "mentor" | "mentee";
  mentorId: string;
  menteeId: string;
  invalidAssignment: boolean;
  matchedAt: unknown;
  availability: string[];
  location: string;
  favoriteColor: string;
  personality: string;
  interest: string;
  goals: string;
  hobbies: string;
  searchText: string;
}

export interface MatchingRow {
  id: string;
  mentor: MatchingProfile | null;
  mentee: MatchingProfile | null;
  matched: boolean;
  needsReview: boolean;
  interests: string;
  availability: string;
}

const text = (value: unknown) => typeof value === "string" ? value : "";
const normalize = (value: string) => value.trim().toLocaleLowerCase();
const emptyAssignment = (value: unknown) => value == null || value === "";
const splitInterests = (value: string) =>
  value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);

export function readMatchingProfile(
  id: string,
  data: Record<string, unknown>
): MatchingProfile | null {
  if (data.role !== "mentor" && data.role !== "mentee") return null;
  const signupName = [text(data.firstName), text(data.lastName)].join(" ").trim();
  const name = text(data.name).trim() || signupName || text(data.email) || "Unnamed profile";
  return {
    id,
    name,
    email: text(data.email),
    role: data.role,
    mentorId: text(data.mentorId),
    menteeId: text(data.menteeId),
    invalidAssignment: [data.mentorId, data.menteeId].some(
      (value) => !emptyAssignment(value) && typeof value !== "string"
    ),
    matchedAt: data.matchedAt,
    availability: Array.isArray(data.availability)
      ? data.availability.filter((value): value is string => typeof value === "string")
      : [],
    location: text(data.location),
    favoriteColor: text(data.favoriteColor),
    personality: text(data.personality),
    interest: text(data.interest),
    goals: text(data.goals),
    hobbies: text(data.hobbies),
    searchText: [name, signupName, text(data.email), text(data.interest)].join(" "),
  };
}

export function hasAssignment(profile: MatchingProfile) {
  return profile.invalidAssignment || Boolean(profile.mentorId || profile.menteeId);
}

export function profileOption(profile: MatchingProfile) {
  return `${profile.name} (${profile.email || profile.id})`;
}

export function resolveProfile(
  input: string,
  role: MatchingProfile["role"],
  profiles: MatchingProfile[]
) {
  const value = normalize(input);
  if (!value) throw new Error(`Choose a ${role} first.`);
  const candidates = profiles.filter((profile) =>
    profile.role === role && [profileOption(profile), profile.name, profile.email]
      .some((option) => normalize(option) === value)
  );
  if (candidates.length === 0) {
    throw new Error(`No registered ${role} found. Choose an account from the suggestions.`);
  }
  if (candidates.length > 1) {
    throw new Error(`More than one ${role} has that name. Choose the suggestion with their email.`);
  }
  if (hasAssignment(candidates[0])) {
    throw new Error(`That ${role} already has a pairing. Choose an unmatched account.`);
  }
  return candidates[0];
}

function sharedInterests(mentor: MatchingProfile, mentee: MatchingProfile) {
  const other = new Set(splitInterests(mentee.interest).map(normalize));
  return [...new Set(splitInterests(mentor.interest).filter((item) => other.has(normalize(item))))]
    .join(", ") || "None listed";
}

export function formatAvailability(values: string[]) {
  return values.map((value) => value.replace(/^(\w+)-(\w+)$/, "$1 $2")).join(" · ") || "None listed";
}

export function getInterestOptions(profiles: MatchingProfile[]): string[] {
  const seen = new Map<string, string>();
  for (const profile of profiles) {
    for (const item of splitInterests(profile.interest)) {
      if (!seen.has(normalize(item))) seen.set(normalize(item), item);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function getAvailabilityOptions(profiles: MatchingProfile[]): string[] {
  return [...new Set(profiles.flatMap((profile) => profile.availability))].sort();
}

export function buildMatchingRows(profiles: MatchingProfile[]): MatchingRow[] {
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  const usedMentees = new Set<string>();
  const rows: MatchingRow[] = [];
  for (const mentor of profiles.filter((profile) => profile.role === "mentor")) {
    const candidate = byId.get(mentor.menteeId);
    const mentee = candidate?.role === "mentee" && candidate.mentorId === mentor.id &&
      !mentor.mentorId && !candidate.menteeId &&
      !mentor.invalidAssignment && !candidate.invalidAssignment
      ? candidate : null;
    if (mentee) usedMentees.add(mentee.id);
    rows.push({
      id: mentor.id,
      mentor,
      mentee,
      matched: Boolean(mentee),
      needsReview: !mentee && hasAssignment(mentor),
      interests: mentee ? sharedInterests(mentor, mentee) : "—",
      availability: mentee
        ? formatAvailability(mentor.availability.filter((slot) => mentee.availability.includes(slot)))
        : "—",
    });
  }
  for (const mentee of profiles.filter((profile) => profile.role === "mentee" && !usedMentees.has(profile.id))) {
    rows.push({ id: `mentee:${mentee.id}`, mentor: null, mentee, matched: false,
      needsReview: hasAssignment(mentee), interests: "—", availability: "—" });
  }
  return rows.sort((a, b) => Number(b.matched) - Number(a.matched) ||
    (a.mentor?.name || a.mentee?.name || "").localeCompare(b.mentor?.name || b.mentee?.name || "") ||
    a.id.localeCompare(b.id));
}

export function filterMatchingRows(
  rows: MatchingRow[],
  search: string,
  matchedOnly: boolean,
  interestFilter: string = "all",
  availabilityFilter: string = "all"
) {
  const value = normalize(search);
  return rows.filter((row) => {
    const people = [row.mentor, row.mentee];

    const matchesSearch = [row.mentor?.searchText, row.mentee?.searchText, row.interests, row.availability]
      .some((field) => field?.toLocaleLowerCase().includes(value));

    const matchesMatched = !matchedOnly || row.matched;

    const matchesInterest =
      interestFilter === "all" ||
      people.some((person) =>
        person && splitInterests(person.interest).some(
          (item) => normalize(item) === normalize(interestFilter)
        )
      );

    const matchesAvailability =
      availabilityFilter === "all" ||
      people.some((person) => person?.availability.includes(availabilityFilter));

    return matchesSearch && matchesMatched && matchesInterest && matchesAvailability;
  });
}

export function formatMatchingDate(value: unknown): string {
  if (value == null || value === "") return "Not recorded";
  if (typeof value === "string" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Timestamp ? value.toDate()
    : typeof value === "string" ? new Date(`${value}T00:00:00`)
    : typeof value === "number" ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase()
    : "Not recorded";
}

export async function subscribeMatchingProfiles(
  uid: string,
  isCurrent: () => boolean,
  onData: (profiles: MatchingProfile[]) => void,
  onError: (message: string) => void
): Promise<() => void> {
  const snapshot = await getDocFromServer(doc(db, "users", uid));
  if (!isCurrent()) return () => {};
  if (!snapshot.exists() || snapshot.data().role !== "admin") {
    throw new Error("Administrator access is required.");
  }
  return onSnapshot(
    query(collection(db, "users"), where("role", "in", ["mentor", "mentee"])),
    (result) => {
      if (!isCurrent()) return;
      const profiles = result.docs.map((item) => readMatchingProfile(item.id, item.data()))
        .filter((profile): profile is MatchingProfile => profile !== null);
      onData(profiles);
    },
    (cause) => {
      if (!isCurrent()) return;
      console.error("Loading matching profiles failed:", cause);
      onError("Unable to load profiles. Check your connection and that the updated matching rules are published.");
    }
  );
}

export async function createMatch(mentorId: string, menteeId: string) {
  const adminId = auth.currentUser?.uid;
  if (!adminId) throw new Error("Sign in as an administrator first.");
  if (!mentorId || !menteeId || mentorId === menteeId) throw new Error("Choose two different registered accounts.");
  await runTransaction(db, async (transaction) => {
    const admin = await transaction.get(doc(db, "users", adminId));
    const mentorRef = doc(db, "users", mentorId);
    const menteeRef = doc(db, "users", menteeId);
    const mentor = await transaction.get(mentorRef);
    const mentee = await transaction.get(menteeRef);
    if (auth.currentUser?.uid !== adminId) throw new Error("Your session changed. Sign in again before matching.");
    if (!admin.exists() || admin.data().role !== "admin") throw new Error("Administrator access is required.");
    if (!mentor.exists() || mentor.data().role !== "mentor" ||
      !mentee.exists() || mentee.data().role !== "mentee") {
      throw new Error("The selected mentor or mentee profile no longer exists or has changed role.");
    }
    if ([mentor.data().mentorId, mentor.data().menteeId, mentee.data().mentorId, mentee.data().menteeId]
      .some((value) => !emptyAssignment(value))) {
      throw new Error("One of these accounts already has a pairing. Refresh and choose unmatched accounts.");
    }
    const matchedAt = serverTimestamp();
    transaction.update(mentorRef, { menteeId, matchedAt, matchedBy: adminId });
    transaction.update(menteeRef, { mentorId, matchedAt, matchedBy: adminId });
  });
}

export interface MatchCompatibility {
  mentorId: string;
  menteeId: string;
  sharedInterestsText: string;
  sharedAvailabilityText: string;
  score: number;
}

export function evaluateCompatibility(mentor: MatchingProfile, mentee: MatchingProfile): MatchCompatibility {
  const interests = sharedInterests(mentor, mentee);
  const sharedSlots = mentor.availability.filter((slot) => mentee.availability.includes(slot));
  const availability = formatAvailability(sharedSlots);

  const tokenCount = interests === "None listed" ? 0 : interests.split(",").length;
  const score = (tokenCount * 2) + (sharedSlots.length * 3);

  return {
    mentorId: mentor.id,
    menteeId: mentee.id,
    sharedInterestsText: interests,
    sharedAvailabilityText: availability,
    score,
  };
}

export function getRankedMentorsForMentee(mentee: MatchingProfile, profiles: MatchingProfile[]): { mentor: MatchingProfile; compatibility: MatchCompatibility }[] {
  const mentors = profiles.filter((p) => p.role === "mentor" && !hasAssignment(p));
  return mentors
    .map((mentor) => ({
      mentor,
      compatibility: evaluateCompatibility(mentor, mentee),
    }))
    .sort((a, b) => b.compatibility.score - a.compatibility.score);
}