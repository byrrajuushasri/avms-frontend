"use client";

import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { getStorageImageUrl } from "@/lib/storage-image-url";
import PageHero from "@/components/PageHero";

import { FaChevronDown, FaSearch, FaSlidersH, FaTimes } from "react-icons/fa";

interface Profile {
  id?: number | string;
  member_id?: string | null;
  name?: string | null;
  full_name?: string | null;
  surname?: string | null;

  photo?: string | null;
  profile_photo?: string | null;
  photo_url?: string | null;
  image?: string | null;
  profile_image?: string | null;

  date_of_birth?: string | null;
  dob?: string | null;
  dateOfBirth?: string | null;

  height?: string | null;
  education?: string | null;
  occupation?: string | null;
  profession?: string | null;

  annual_income?: string | number | null;
  income?: string | number | null;

  address?: string | null;
  city?: string | null;
  location?: string | null;
  district?: string | null;
  mandal?: string | null;
  sangham?: string | null;
  state?: string | null;

  gender?: string | null;
  status?: string | null;
  marital_status?: string | null;

  mother_tongue?: string | null;
  language?: string | null;
  nakshatra?: string | null;
  community?: string | null;
  caste?: string | null;
  preferred_requirements?: string | null;

  [key: string]: unknown;
}

interface MatchProfile {
  id: string;
  memberId: string;
  name: string;
  age: number | null;
  dateOfBirth: string;
  height: string;
  language: string;
  community: string;
  nakshatra: string;
  city: string;
  address: string;
  state: string;
  education: string;
  profession: string;
  fatherGotram: string;
  motherGotram: string;
  preferredRequirements: string;
  image: string;
}

interface MatrimonialSessionUser {
  account_type?: string;
  matrimonial_id?: number | string | null;
}

type InterestRequestStatus = "Pending" | "Accepted" | "Rejected";

interface InterestRequest {
  id: number;
  status: InterestRequestStatus;
  profile: Profile | null;
  created_at?: string;
}

interface InterestRequestCounts {
  likes: number;
  requests: number;
  accepted: number;
  sent: number;
}

const DEFAULT_IMAGE = "/images/default-profile.jpg";
const PROFILES_PER_PAGE = 8;

const EMPTY_REQUEST_COUNTS: InterestRequestCounts = {
  likes: 0,
  requests: 0,
  accepted: 0,
  sent: 0,
};

const normalizeRequestStatus = (status: unknown): InterestRequestStatus => {
  const normalized = String(status || "Pending").toLowerCase();
  if (normalized === "accepted") return "Accepted";
  if (normalized === "rejected") return "Rejected";
  return "Pending";
};

const getRequestList = (data: unknown): InterestRequest[] => {
  if (Array.isArray(data)) return data as InterestRequest[];
  if (!data || typeof data !== "object") return [];

  const response = data as Record<string, unknown>;
  const requests = Array.isArray(response.requests)
    ? response.requests
    : Array.isArray(response.data)
      ? response.data
      : [];
  return requests as InterestRequest[];
};

const getSurname = (value: unknown, depth = 0): string => {
  if (depth > 3 || !value || typeof value !== "object") return "";
  if (Array.isArray(value)) {
    return value.map((item) => getSurname(item, depth + 1)).find(Boolean) || "";
  }

  const record = value as Record<string, unknown>;
  if (typeof record.surname === "string" && record.surname.trim()) {
    return record.surname.trim();
  }

  return [record.data, record.member, record.membership, record.profile]
    .map((nested) => getSurname(nested, depth + 1))
    .find(Boolean) || "";
};

const getProfileDisplayName = (profile?: Profile | null): string => {
  const name = profile?.name?.trim() || profile?.full_name?.trim() || "";
  const surname = getSurname(profile);

  if (!name) return surname || "Matrimonial profile";
  if (!surname || name.toLowerCase().endsWith(surname.toLowerCase())) {
    return name;
  }

  return `${name} ${surname}`;
};

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://avms-backend-production.up.railway.app";

const API_BASE_URL = BACKEND_URL.replace(/\/+$/, "");

const subscribeToStorage = (callback: () => void) => {
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("storage", callback);
  };
};

const getStoredUser = () => {
  return localStorage.getItem("user");
};

/** Profile ID from the approval email link (/search?highlight=12). */
const getHighlightId = () =>
  new URLSearchParams(window.location.search).get("highlight");

const subscribeToNothing = () => () => {};

export default function MatchesPage() {
  // USER SESSION
  const storedUser = useSyncExternalStore(
    subscribeToStorage,
    getStoredUser,
    () => null
  );

  const highlightId = useSyncExternalStore(
    subscribeToNothing,
    getHighlightId,
    () => null
  );

  const loggedInUser = useMemo<MatrimonialSessionUser | null>(() => {
    if (!storedUser) return null;

    try {
      return JSON.parse(storedUser) as MatrimonialSessionUser;
    } catch {
      return null;
    }
  }, [storedUser]);

  // STATES
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  // Age / City filters are tucked behind the filter icon.
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPreferences, setSelectedPreferences] = useState<{
    name: string;
    requirements: string;
  } | null>(null);

  const [sentRequestStatuses, setSentRequestStatuses] = useState<
    Record<string, InterestRequestStatus>
  >({});

  const [incomingRequests, setIncomingRequests] = useState<
    InterestRequest[]
  >([]);

  const [requestCounts, setRequestCounts] =
    useState<InterestRequestCounts>(EMPTY_REQUEST_COUNTS);

  const [showIncomingRequests, setShowIncomingRequests] = useState(false);

  const [requestsLoading, setRequestsLoading] = useState(false);

  const [requestingProfileId, setRequestingProfileId] = useState<
    string | null
  >(null);

  const [acceptingRequestId, setAcceptingRequestId] = useState<number | null>(
    null
  );

  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");

  // ACCEPTED PROFILES
  const acceptedProfileIds = useMemo(() => {
    const profileIds = new Set<string>();

    Object.entries(sentRequestStatuses).forEach(([profileId, status]) => {
      if (status === "Accepted") {
        profileIds.add(profileId);
      }
    });

    incomingRequests.forEach((request) => {
      if (request.status === "Accepted" && request.profile?.id != null) {
        profileIds.add(String(request.profile.id));
      }
    });

    return profileIds;
  }, [incomingRequests, sentRequestStatuses]);

  // IMAGE URL
  const getImageUrl = (photo?: string | null): string => {
    return getStorageImageUrl(photo, API_BASE_URL) || DEFAULT_IMAGE;
  };

  // PROFILE PHOTO
  const getProfilePhoto = (profile: Profile): string | null => {
    const photo =
      profile.photo ||
      profile.profile_photo ||
      profile.photo_url ||
      profile.image ||
      profile.profile_image;

    if (typeof photo !== "string") return null;

    return photo.trim() || null;
  };

  // CALCULATE AGE
  const calculateAge = (dob?: string | null): number | null => {
    if (!dob) return null;

    const birthDate = new Date(dob);

    if (Number.isNaN(birthDate.getTime())) return null;

    const today = new Date();

    let result = today.getFullYear() - birthDate.getFullYear();

    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < birthDate.getDate())
    ) {
      result--;
    }

    return result >= 0 && result <= 100 ? result : null;
  };

  // FETCH PROFILES AND REQUESTS
  useEffect(() => {
    let cancelled = false;

    const fetchProfiles = async () => {
      try {
        setLoading(true);
        setError("");

        setIncomingRequests([]);
        setSentRequestStatuses({});
        setRequestCounts(EMPTY_REQUEST_COUNTS);

        setRequestError("");
        setRequestMessage("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to view matrimonial profiles.");
        }

        const response = await fetch(
          `${API_BASE_URL}/matrimonial-users`,
          {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const responseText = await response.text();

        if (!response.ok) {
          let message = responseText;

          try {
            const parsedError = JSON.parse(responseText);

            message = parsedError.message
              ? Array.isArray(parsedError.message)
                ? parsedError.message.join(", ")
                : parsedError.message
              : responseText;
          } catch {
            // Keep original response.
          }

          if (response.status === 401) {
            throw new Error(
              "Your session is invalid or expired. Please log in again."
            );
          }

          throw new Error(`API Error ${response.status}: ${message}`);
        }

        let result: unknown;

        try {
          result = JSON.parse(responseText);
        } catch {
          throw new Error("The backend returned invalid JSON.");
        }

        let profileList: Profile[] = [];

        if (Array.isArray(result)) {
          profileList = result as Profile[];
        } else if (result && typeof result === "object") {
          const data = result as Record<string, unknown>;

          if (Array.isArray(data.data)) {
            profileList = data.data as Profile[];
          } else if (Array.isArray(data.result)) {
            profileList = data.result as Profile[];
          } else if (Array.isArray(data.members)) {
            profileList = data.members as Profile[];
          } else if (Array.isArray(data.profiles)) {
            profileList = data.profiles as Profile[];
          }
        }

        // Matrimony profiles carry their own surname and location; no
        // Membership lookups are needed.
        if (!cancelled) {
          setProfiles(profileList);
        }

        // FETCH INTEREST REQUESTS
        try {
          if (!cancelled) {
            setRequestsLoading(true);
            setRequestError("");
          }

          const [receivedResponse, sentResponse] = await Promise.all([
            fetch(
              `${API_BASE_URL}/matrimonial-users/requests/received`,
              {
                cache: "no-store",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            ),

            fetch(`${API_BASE_URL}/matrimonial-users/requests/sent`, {
              cache: "no-store",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }),
          ]);

          const [receivedData, sentData] = await Promise.all([
            receivedResponse.json(),
            sentResponse.json(),
          ]);

          if (!receivedResponse.ok || !sentResponse.ok) {
            const failedData = !receivedResponse.ok
              ? receivedData
              : sentData;

            const message = Array.isArray(failedData?.message)
              ? failedData.message.join(", ")
              : failedData?.message;

            throw new Error(
              message || "Could not load your interest requests."
            );
          }

          if (!cancelled) {
            const receivedList = getRequestList(receivedData).map((request) => ({
              ...request,
              status: normalizeRequestStatus(request.status),
            }));

            const sentList = getRequestList(sentData).map((request) => ({
              ...request,
              status: normalizeRequestStatus(request.status),
            }));

            const counts = receivedData?.counts;

            setIncomingRequests(receivedList);

            setRequestCounts({
              likes: Number(counts?.likes) || receivedList.length,
              requests: Number(counts?.requests) || 0,
              accepted: Number(counts?.accepted) || 0,
              sent: sentList.length,
            });

            setSentRequestStatuses(
              Object.fromEntries(
                sentList
                  .filter((request) => request.profile?.id != null)
                  .map((request) => [
                    String(request.profile?.id),
                    request.status,
                  ])
              )
            );
          }
        } catch (requestLoadError) {
          console.error(
            "Failed to fetch matrimonial requests:",
            requestLoadError
          );

          if (!cancelled) {
            setRequestError(
              requestLoadError instanceof Error
                ? requestLoadError.message
                : "Could not load your interest requests."
            );
          }
        } finally {
          if (!cancelled) {
            setRequestsLoading(false);
          }
        }
      } catch (err) {
        console.error("Failed to fetch matrimonial profiles:", err);

        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load profiles."
          );

          setProfiles([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProfiles();

    return () => {
      cancelled = true;
    };
  }, [loggedInUser]);

  // SEND INTEREST REQUEST
  const sendInterestRequest = async (profileId: string) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setRequestError("Please log in to send an interest request.");
      return;
    }

    setRequestingProfileId(profileId);
    setRequestError("");
    setRequestMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/matrimonial-users/${encodeURIComponent(
          profileId
        )}/request`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(", ")
          : result?.message;

        throw new Error(message || "Could not send your interest request.");
      }

      const status: InterestRequestStatus =
        normalizeRequestStatus(result?.request?.status);

      setSentRequestStatuses((current) => ({
        ...current,
        [profileId]: status,
      }));
      setRequestCounts((current) => ({ ...current, sent: current.sent + 1 }));

      setRequestMessage(
        result?.message || "Interest request sent successfully."
      );
    } catch (sendError) {
      setRequestError(
        sendError instanceof Error
          ? sendError.message
          : "Could not send your interest request."
      );
    } finally {
      setRequestingProfileId(null);
    }
  };

  // ACCEPT INTEREST REQUEST
  const acceptInterestRequest = async (requestId: number) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setRequestError("Please log in to accept an interest request.");
      return;
    }

    setAcceptingRequestId(requestId);
    setRequestError("");
    setRequestMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/matrimonial-users/requests/${requestId}/accept`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(", ")
          : result?.message;

        throw new Error(message || "Could not accept this request.");
      }

      setIncomingRequests((current) =>
        current.map((request) =>
          request.id === requestId
            ? { ...request, status: "Accepted" }
            : request
        )
      );

      setRequestCounts((current) => ({
        ...current,
        requests: Math.max(0, current.requests - 1),
        accepted: current.accepted + 1,
      }));

      setRequestMessage(
        result?.message || "Request accepted. You can now view the profile."
      );
    } catch (acceptError) {
      setRequestError(
        acceptError instanceof Error
          ? acceptError.message
          : "Could not accept this request."
      );
    } finally {
      setAcceptingRequestId(null);
    }
  };

  // CONVERT API DATA FOR DISPLAY
  const displayProfiles = useMemo<MatchProfile[]>(() => {
    return profiles
      .filter(
        (profile) => profile.id !== undefined && profile.id !== null
      )
      .map((profile) => {
        const databaseId = String(profile.id);

        const memberId =
          profile.member_id || `AV${databaseId.padStart(5, "0")}`;

        const name = getProfileDisplayName(profile);

        const calculatedAge = calculateAge(
          profile.date_of_birth ||
            profile.dob ||
            profile.dateOfBirth
        );
        const rawDateOfBirth =
          profile.date_of_birth || profile.dob || profile.dateOfBirth;
        const parsedDateOfBirth = rawDateOfBirth
          ? new Date(rawDateOfBirth)
          : null;
        const formattedDateOfBirth =
          parsedDateOfBirth && !Number.isNaN(parsedDateOfBirth.getTime())
            ? parsedDateOfBirth.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "Date of birth not available";
        const dateOfBirth =
          calculatedAge !== null && formattedDateOfBirth !== "Date of birth not available"
            ? `${formattedDateOfBirth} (${calculatedAge})`
            : formattedDateOfBirth;

        const profileCity =
          profile.city ||
          profile.location ||
          profile.district ||
          profile.mandal ||
          "Location not available";

        const photo = getProfilePhoto(profile);

        return {
          id: databaseId,
          memberId: String(memberId),
          name: String(name),
          age: calculatedAge,
          dateOfBirth,

          height: String(profile.height || "Height not available"),

          language: String(
            profile.mother_tongue || profile.language || "Telugu"
          ),

          community: String(
            profile.community || profile.caste || "Arya Vysya"
          ),

          nakshatra: String(profile.nakshatra || profile.nakshatram || ""),

          city: String(profileCity),

          address: String(
            profile.address ||
              [profileCity, profile.state].filter(Boolean).join(", ")
          ),

          state: String(profile.state || "Telangana"),

          education: String(
            profile.education || "Education not available"
          ),

          fatherGotram: String(profile.father_gotram || "Not available"),

          motherGotram: String(profile.mother_gotram || "Not available"),

          preferredRequirements: String(profile.preferred_requirements || ""),

          profession: String(
            profile.occupation ||
              profile.profession ||
              "Profession not available"
          ),

          image: getImageUrl(photo),
        };
      });
  }, [profiles]);

  // FILTER PROFILES
  const filteredMatches = useMemo(() => {
    // The profile chosen in the approval email is shown first.
    const ordered = highlightId
      ? [
          ...displayProfiles.filter((member) => member.id === highlightId),
          ...displayProfiles.filter((member) => member.id !== highlightId),
        ]
      : displayProfiles;

    return ordered.filter((member) => {
      const searchValue = search.trim().toLowerCase();

      const searchMatch =
        !searchValue ||
        member.name.toLowerCase().includes(searchValue) ||
        member.memberId.toLowerCase().includes(searchValue) ||
        // Matrimonial ID as shown in emails, e.g. "12" or "#12".
        member.id === searchValue.replace(/^#/, "");

      let ageMatch = true;

      if (age) {
        // Values look like "21-25".
        const [minAge, maxAge] = age.split("-").map(Number);
        ageMatch =
          member.age !== null && member.age >= minAge && member.age <= maxAge;
      }

      const cityMatch = !city || member.city === city;

      return searchMatch && ageMatch && cityMatch;
    });
  }, [displayProfiles, search, age, city, highlightId]);

  // Bring the highlighted profile into view once the list has loaded.
  const highlightShown = displayProfiles.some(
    (member) => member.id === highlightId
  );
  useEffect(() => {
    if (!highlightShown) return;
    document
      .getElementById(`profile-${highlightId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightShown, highlightId]);

  // CITIES
  const cities = useMemo(() => {
    const citySet = new Set<string>();

    displayProfiles.forEach((member) => {
      if (member.city !== "Location not available") {
        citySet.add(member.city);
      }
    });

    return Array.from(citySet).sort();
  }, [displayProfiles]);

  // PAGINATION
  const totalPages = Math.ceil(
    filteredMatches.length / PROFILES_PER_PAGE
  );

  const paginatedMatches = filteredMatches.slice(
    (currentPage - 1) * PROFILES_PER_PAGE,
    currentPage * PROFILES_PER_PAGE
  );

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearch("");
    setAge("");
    setCity("");
    setCurrentPage(1);
  };

  // LOADING
  if (loading) {
    return (
      <main className="min-h-screen bg-[#fffafa] px-4 py-10">
        <div className="mx-auto max-w-6xl animate-pulse space-y-5">
          <div className="mx-auto h-8 w-64 rounded bg-gray-200" />

          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm sm:flex-row"
            >
              <div className="h-40 w-40 rounded-xl bg-gray-200" />

              <div className="flex-1 space-y-4">
                <div className="h-5 w-40 rounded bg-gray-200" />
                <div className="h-4 w-3/4 rounded bg-gray-100" />
                <div className="h-4 w-1/2 rounded bg-gray-100" />
                <div className="h-12 w-full rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </main>
    );
  }

  // ERROR
  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fffafa] px-4 py-12">
        <div className="w-full max-w-xl rounded-2xl border border-red-100 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
            <FaTimes className="text-xl text-red-500" />
          </div>

          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Unable to Load Profiles
          </h1>

          <p className="mt-3 break-words text-sm text-gray-600">
            {error}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!loggedInUser && (
              <Link
                href="/login"
                className="rounded-lg bg-[#800018] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#600012]"
              >
                Log In
              </Link>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-rose-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#800018] transition hover:bg-rose-50"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  // MAIN PAGE
  const selectCls =
    "h-12 w-full cursor-pointer appearance-none rounded-2xl border border-[#d9c9cb] bg-white pl-4 pr-10 text-base text-gray-900 outline-none transition focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15";
  const activeFilters = (age ? 1 : 0) + (city ? 1 : 0);
  const known = (value: string) => value && !/not available/i.test(value);

  return (
    <main className="min-h-screen bg-white pb-10 app:min-h-0">
      <PageHero title="Find your perfect match" width="max-w-5xl" />
      <div className="mx-auto max-w-5xl px-6 pt-1">

        {loggedInUser && (
          <button
            type="button"
            onClick={() => setShowIncomingRequests((current) => !current)}
            className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-[#fbf3f4] px-4 py-3 text-left text-[14px] text-gray-700 sm:max-w-xl"
          >
            <span className="min-w-0">
              <b className="text-[#800018]">{requestCounts.requests}</b> pending ·{" "}
              <b className="text-[#800018]">{requestCounts.accepted}</b> accepted ·{" "}
              <b className="text-[#800018]">{requestCounts.sent}</b> sent
            </span>
            <span className="shrink-0 font-bold text-[#800018]">
              {showIncomingRequests ? "Back to matches" : "View requests ›"}
            </span>
          </button>
        )}

        {(requestError || requestMessage) && !showIncomingRequests && (
          <p
            role={requestError ? "alert" : "status"}
            className={`mt-4 rounded-xl px-4 py-3 text-sm ${requestError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
          >
            {requestError || requestMessage}
          </p>
        )}

        {/* SEARCH + FILTERS */}
        <section className="mt-4 border-b border-gray-200 pb-4">
          <div className="flex gap-3">
            <div className="relative min-w-0 flex-1">
              <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400" />
              <input
                type="search"
                aria-label="Search by name or matrimonial ID"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search name or ID"
                className="h-12 w-full rounded-2xl border border-[#d9c9cb] bg-white pl-11 pr-4 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((current) => !current)}
              aria-expanded={showFilters}
              aria-label="Filters"
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition ${
                showFilters || activeFilters > 0
                  ? "border-[#800018] bg-[#fbf1f2] text-[#800018]"
                  : "border-[#d9c9cb] bg-white text-gray-700"
              }`}
            >
              <FaSlidersH />
              {activeFilters > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#800018] px-1 text-[11px] font-bold text-white">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>

          {showFilters && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-xl" style={{ animation: "app-fade-in 150ms ease-out" }}>
              <div className="relative">
                <select
                  aria-label="Age"
                  value={age}
                  onChange={(event) => {
                    setAge(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={selectCls}
                >
                  <option value="">Any age</option>
                  <option value="21-25">21 - 25</option>
                  <option value="26-30">26 - 30</option>
                  <option value="31-35">31 - 35</option>
                  <option value="36-40">36 - 40</option>
                  <option value="41-45">41 - 45</option>
                  <option value="46-50">46 - 50</option>
                </select>
                <FaChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-600" />
              </div>
              <div className="relative">
                <select
                  aria-label="City"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={selectCls}
                >
                  <option value="">All cities</option>
                  {cities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <FaChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-600" />
              </div>
            </div>
          )}

          {(search || age || city) && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 flex items-center gap-2 text-[14px] font-bold text-[#800018]"
            >
              <FaTimes />
              Clear filters
            </button>
          )}
        </section>

        {showIncomingRequests && (
          <section className="py-6">
            <h2 className="text-xl font-extrabold text-gray-900">Requests received</h2>
            {(requestError || requestMessage) && (
              <p
                role={requestError ? "alert" : "status"}
                className={`mt-3 rounded-xl px-4 py-3 text-sm ${requestError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
              >
                {requestError || requestMessage}
              </p>
            )}
            {requestsLoading ? (
              <p className="mt-4 text-[15px] text-gray-500">Loading your requests...</p>
            ) : incomingRequests.length > 0 ? (
              <ul className="mt-2 divide-y divide-gray-200">
                {incomingRequests.map((request) => {
                  const requester = request.profile;
                  const requesterId = requester?.id;
                  const requesterName = getProfileDisplayName(requester);

                  return (
                    <li key={request.id} className="flex items-center justify-between gap-4 py-4">
                      <div className="min-w-0">
                        <p className="truncate text-[17px] font-bold text-gray-900">{requesterName}</p>
                        <p className="mt-0.5 text-[15px] text-gray-500">{request.status}</p>
                      </div>
                      {request.status === "Pending" && (
                        <button
                          type="button"
                          disabled={acceptingRequestId === request.id}
                          onClick={() => acceptInterestRequest(request.id)}
                          className="h-12 shrink-0 rounded-2xl bg-[#800018] px-6 text-[15px] font-bold text-white transition hover:bg-[#600012] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {acceptingRequestId === request.id ? "Accepting..." : "Accept"}
                        </button>
                      )}
                      {request.status === "Accepted" && requesterId != null && (
                        <Link
                          href={`/profile/${encodeURIComponent(String(requesterId))}`}
                          className="flex h-12 shrink-0 items-center rounded-2xl border-2 border-[#800018] px-5 text-[15px] font-bold text-[#800018] transition hover:bg-[#fbf1f2]"
                        >
                          View profile
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 rounded-2xl bg-gray-50 px-4 py-6 text-center text-[15px] text-gray-500">
                You have not received any interest requests yet.
              </p>
            )}
          </section>
        )}

        {/* PROFILE RESULTS */}
        {!showIncomingRequests && (
          <>
            {filteredMatches.length > 0 ? (
              <div className="grid divide-y divide-gray-200 lg:grid-cols-2 lg:gap-x-10 lg:divide-y-0">
                {paginatedMatches.map((member) => {
                  const highlighted = member.id === highlightId;
                  const ageText = member.age !== null ? `${member.age} years` : member.dateOfBirth;
                  const facts = [
                    ["Studied", member.education],
                    ["Work", member.profession],
                    ["Star", member.nakshatra],
                    ["Lives in", member.address],
                  ].filter(([, value]) => known(value));
                  const ownProfile = Number(loggedInUser?.matrimonial_id) === Number(member.id);

                  return (
                    <article
                      key={member.id}
                      id={`profile-${member.id}`}
                      className={`relative py-6 lg:border-b lg:border-gray-200 ${
                        highlighted
                          ? "reg-glow my-4 rounded-2xl border-2 border-[#e7c875] px-4 shadow-[0_0_18px_rgba(231,200,117,0.6)]"
                          : ""
                      }`}
                    >
                      {highlighted && (
                        <span className="absolute -top-3 left-4 rounded-full bg-[#800018] px-3 py-1 text-[11px] font-bold text-[#ffe7a8] shadow">
                          💞 You liked this profile – send your interest
                        </span>
                      )}

                      <div className="flex gap-5">
                        <div className="h-[150px] w-[112px] shrink-0 overflow-hidden rounded-2xl bg-[#f8ecee] sm:h-[170px] sm:w-[130px]">
                          <img
                            src={member.image}
                            alt={`${member.name} profile`}
                            width={130}
                            height={170}
                            loading="lazy"
                            className="h-full w-full object-cover object-top"
                            onError={(event) => {
                              const img = event.currentTarget;
                              img.onerror = null;
                              img.src = DEFAULT_IMAGE;
                            }}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-xl font-extrabold leading-tight text-gray-900">{member.name}</h3>
                          <p className="mt-1 text-[15px] text-gray-600">
                            {[ageText, known(member.height) ? member.height : ""].filter(Boolean).join(", ")}
                          </p>
                          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
                            {facts.map(([label, value]) => (
                              <Fragment key={label}>
                                <dt className="text-gray-500">{label}</dt>
                                <dd className="min-w-0 break-words text-gray-900 line-clamp-2">{value}</dd>
                              </Fragment>
                            ))}
                          </dl>
                        </div>
                      </div>

                      <p className="mt-4 text-[15px] text-gray-600">
                        Gotram:{" "}
                        <span className="text-gray-900">
                          father {member.fatherGotram}, mother {member.motherGotram}
                        </span>
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {acceptedProfileIds.has(member.id) ? (
                          <Link
                            href={`/profile/${member.id}`}
                            className="flex h-14 items-center justify-center rounded-2xl bg-[#800018] px-3 text-[16px] font-bold text-white transition hover:bg-[#600012]"
                          >
                            View profile
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              Boolean(sentRequestStatuses[member.id]) ||
                              requestingProfileId === member.id ||
                              ownProfile
                            }
                            onClick={() => sendInterestRequest(member.id)}
                            className="flex h-14 items-center justify-center rounded-2xl bg-[#800018] px-3 text-[16px] font-bold text-white transition hover:bg-[#600012] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {requestingProfileId === member.id
                              ? "Sending..."
                              : sentRequestStatuses[member.id]
                                ? `Request ${sentRequestStatuses[member.id].toLowerCase()}`
                                : "Send request"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPreferences({
                              name: member.name,
                              requirements: member.preferredRequirements,
                            })
                          }
                          className="flex h-14 items-center justify-center rounded-2xl border border-[#d9c3c6] bg-white px-2 text-[15px] font-bold text-[#800018] transition hover:bg-[#fbf1f2]"
                        >
                          Partner preferences
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* NO RESULTS */
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fbeef0]">
                  <FaSearch className="text-xl text-[#800018]" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-gray-900">No matching profiles</h3>
                <p className="mt-2 text-[15px] text-gray-500">Try changing your search filters.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 h-12 rounded-2xl bg-[#800018] px-6 text-[15px] font-bold text-white transition hover:bg-[#600012]"
                >
                  Clear filters
                </button>
              </div>
            )}
          </>
        )}

        {/* PAGINATION */}
        {totalPages > 1 && !showIncomingRequests && (
          <nav
            aria-label="Profile pages"
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
              disabled={currentPage === 1}
              className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-[#800018] transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                aria-current={
                  currentPage === page ? "page" : undefined
                }
                className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition ${
                  currentPage === page
                    ? "border-[#800018] bg-[#800018] text-white"
                    : "border-rose-200 bg-white text-[#800018] hover:bg-rose-50"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(totalPages, page + 1)
                )
              }
              disabled={currentPage === totalPages}
              className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-[#800018] transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        )}

        {selectedPreferences && (
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedPreferences(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="preferred-requirements-title"
              className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="preferred-requirements-title" className="text-lg font-bold text-gray-900">
                    Preferred Requirements
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">{selectedPreferences.name}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close preferred requirements"
                  onClick={() => setSelectedPreferences(null)}
                  className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                >
                  <FaTimes />
                </button>
              </div>
              <p className="mt-5 whitespace-pre-wrap break-words rounded-xl bg-rose-50/70 p-4 text-sm leading-6 text-gray-700">
                {selectedPreferences.requirements.trim() || "No preferred requirements added."}
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
