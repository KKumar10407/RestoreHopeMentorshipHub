import { useState, useEffect } from "react";
import ProfileHeader from "../components/ProfileHeader";
import { onAuthStateChanged } from "firebase/auth";
import InfoCard from "../components/InfoCard";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import AvailabilityTable from "../components/AvailabilityTable";
import { DAYS, SLOTS, emptyAvailability } from "../types";
import type { Availability, Day, Role, SlotKey, UserProfile } from "../types";
import { Navigate } from "react-router";



interface ProfileProps {
  role?: Role;
}

type TextField = Exclude<keyof UserProfile, "availability" | "role">;

const fullNameData = (data: {firstName?: string; lastName ?: string}) => `${data.firstName ?? ""} ${data.lastName ?? ""}`.trim();

const availabilityToList = (availability: Availability) =>
  DAYS.flatMap((day) =>
    SLOTS.filter((slot) => availability[day][slot.key]).map((slot) => `${day}-${slot.label}`)
  );

const availabilityFromList = (list: string[]): Availability =>
  Object.fromEntries(
    DAYS.map((day) => [
      day,
      Object.fromEntries(SLOTS.map((slot) => [slot.key, list.includes(`${day}-${slot.label}`)])),
    ])
  ) as Availability;

export default function Profile({ role = "mentor" }: ProfileProps) {
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingAvailability, setIsEditingAvailability] = useState(false);
  
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  //const [savedName, setSavedName] = useState("");
 
  const [saved, setSaved] = useState<Pick<UserProfile, TextField>>({
    name: "",
    location: "",
    favoriteColor: "",
    personality: "",
    interest: "",
    goals: "",
    hobbies: "",
  });
 
  const [pairedName, setPairedName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  
  const [profile, setProfile] = useState<UserProfile>({
    name: "",
    role,
    location: "",
    favoriteColor: "",
    personality: "",
    interest: "",
    goals: "",
    hobbies: "",
    availability: emptyAvailability(),
  });

  //This loads the signed-in mentor's saved name and their paired mentee's name
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUid(null);
        setLoading(false);
        return;
      }

      setUid(user.uid);

      try {
        const snapshot = await getDoc(doc(db, "users", user.uid));
        const data = snapshot.data();

        if (data) {
          const loaded = {
            name: data.name || fullNameData(data),
            location: data.location ?? "",
            favoriteColor: data.favoriteColor ?? "",
            personality: data.personality ?? "",
            interest: data.interest ?? "",
            goals: data.goals ?? "",
            hobbies: data.hobbies ?? "",
          };
          setSaved(loaded);
          const userRole: Role = data.role === "mentee" ? "mentee" : "mentor";
          const loadedAvailability = Array.isArray(data.availability)
            ? availabilityFromList(data.availability)
            : emptyAvailability();
          setProfile((prev) => ({ ...prev, ...loaded, role: userRole, availability: loadedAvailability }));

          const pairedId = userRole === "mentor" ? data.menteeId : data.mentorId;

          if (pairedId) {
            try {
              const pairedSnapshot = await getDoc(doc(db, "users", pairedId));
              const pairedData = pairedSnapshot.data() ?? {};
              setPairedName(pairedData.name || fullNameData(pairedData));
            } catch (cause) {
              console.error("Loading mentee failed:", cause);
            }
          }
        }
      }catch (cause) {
        console.error("Loading profile failed:", cause);
        setError("Unable to load your profile. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

async function handleSaveName() {
    if (!uid || isSaving) {
      return;
    }

    // Match limits used at Firestore limit of 201.
    // const fullName = profile.name.trim().replace(/\s+/g, " ");
    // if (!fullName || fullName.length > 201) {
    //   setError("Enter a name up to 201 characters.");
    //   return;
    // }

    const details = {
      name: profile.name.trim().replace(/\s+/g, " "),
      location: profile.location.trim(),
      favoriteColor: profile.favoriteColor.trim(),
      personality: profile.personality.trim(),
      interest: profile.interest.trim(),
      goals: profile.goals.trim(),
      hobbies: profile.hobbies.trim(),
    };

    if (!details.name || details.name.length > 201) {
      setError("Enter a name up to 201 characters.");
      return;
    }

    if (Object.values(details).some((value) => value.length > 2000)) {
      setError("Each field can be up to 2000 characters.");
      return;
    }
    
    setError("");
    setIsSaving(true);

    try {
      await updateDoc(doc(db, "users", uid), { ...details, updatedAt: serverTimestamp() });
      setSaved(details);
      setProfile((prev) => ({ ...prev, ...details }));
      setIsEditingProfile(false);

    } catch (cause) {
      console.error("Saving name failed:", cause);
      setError("Unable to save your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  //goes back to previous saved name if cancel is clicked
  function handleCancelName() {
    setProfile((prev) => ({ ...prev, ...saved }));
    setError("");
    setIsEditingProfile(false);
  }

  async function handleToggleAvailability() {
    if (!isEditingAvailability) {
      setIsEditingAvailability(true);
      return;
    }

    if (!uid || isSaving) {
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      await updateDoc(doc(db, "users", uid), {
        availability: availabilityToList(profile.availability),
        updatedAt: serverTimestamp(),
      });
      setIsEditingAvailability(false);
    } catch (cause) {
      console.error("Saving availability failed:", cause);
      setError("Unable to save your availability. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }



  // Returns a handler that updates one text field and leaves the rest alone
  const setField = (key: TextField) => (value: string) =>
    setProfile((prev) => ({ ...prev, [key]: value }));

  const toggleSlot = (day: Day, slot: SlotKey) =>
    setProfile((prev) => ({
      ...prev,
      availability: {
        ...prev.availability,
        [day]: { ...prev.availability[day], [slot]: !prev.availability[day][slot] },
      },
    }));


  if (loading) {
    return (
      <p role="status" className="p-6">
        Loading profile…
      </p>
    );
  }

  if (!uid) {
    return <Navigate to="/login" replace />;
  }


  return (
    <main className="min-h-screen bg-[#eddcf2] px-4 pb-12 pt-6 text-[#3a2540]">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
        <ProfileHeader
          name={profile.name}
          pairedName={pairedName}
          role={profile.role}
          isEditing={isEditingProfile}
          isSaving={isSaving}
          onNameChange={setField("name")}
          //onToggleEdit={() => setIsEditingProfile((v) => !v)}
          onEdit={() => setIsEditingProfile(true)}
          onSave={handleSaveName}
          onCancel={handleCancelName}
        />

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <InfoCard
            title="Personal details"
            isEditing={isEditingProfile}
            rows={[
              { label: "Currently lives in", value: profile.location, onChange: setField("location") },
              { label: "Favorite color", value: profile.favoriteColor, onChange: setField("favoriteColor") },
              { label: "3 words to describe their personality", value: profile.personality, onChange: setField("personality") },
            ]}
          />
          <InfoCard
            title="Interests & goals"
            isEditing={isEditingProfile}
            rows={[
              { label: "Interested because", value: profile.interest, onChange: setField("interest") },
              { label: "Goals to work on", value: profile.goals, onChange: setField("goals") },
              { label: "Hobbies", value: profile.hobbies, onChange: setField("hobbies") },
            ]}
          />
        </div>

        <AvailabilityTable
          availability={profile.availability}
          isEditing={isEditingAvailability}
          // onToggleEdit={() => setIsEditingAvailability((v) => !v)}
          onToggleEdit={handleToggleAvailability}
          onToggleSlot={toggleSlot}
        />
      </div>
    </main>
  );
}