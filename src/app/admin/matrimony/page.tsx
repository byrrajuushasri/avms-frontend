
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaUsers,
  FaEllipsisV,
  FaSearch,
  FaPlus,
  FaEye,
  FaEdit,
  FaTrash,
  FaTimes,
  FaCheck,
  FaEnvelope,
  FaBan,
} from "react-icons/fa";
import { getStorageImageUrl } from "@/lib/storage-image-url";
import AdminDialog, {
  type AdminDialogOptions,
} from "@/components/admin/AdminDialog";

interface MatrimonialUser {
  id: number;
  member_id: string | null;
  profile_category: string | null;
  surname: string | null;
  name: string;
  gender?: string | null;
  father_name: string | null;
  mother_name: string | null;
  gotram: string | null;
  nakshatram: string | null;
  padham: number | null;
  rasi: string | null;
  color: string | null;
  date_of_birth: string | null;
  requests_sent?: number | null;
  requests_sent_accepted?: number | null;
  requests_received?: number | null;
  requests_received_accepted?: number | null;
  height: string | null;
  education: string | null;
  occupation: string | null;
  annual_income: string | null;
  mobile: string | null;
  email: string | null;
  address: string | null;
  family_details?: string | null;
  brother_details?: string | null;
  sister_details?: string | null;
  property_details?: string | null;
  preferred_requirements?: string | null;
  photo: string | null;
  status: string;
  approved_at?: string | null;
  expiry_date?: string | null;
  created_at: string;
  registered_at?: string;
  updated_at: string;
  location?: string | null;
  father_occupation?: string | null;
  mother_occupation?: string | null;
  marital_status?: string | null;
}

interface AdminRequestCount {
  profile_id: number;
  requests_sent: number;
  requests_sent_accepted: number;
  requests_received: number;
  requests_received_accepted: number;
}

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "https://avms-backend-production.up.railway.app"
).replace(/\/+$/, "");

const getAdminToken = () =>
  localStorage.getItem("access_token") ||
  localStorage.getItem("adminToken") ||
  localStorage.getItem("token");

const isPendingStatus = (status: string | null | undefined) =>
  !status || status.trim().toLowerCase() === "pending";

export default function AdminDashboard() {
  const [users, setUsers] = useState<MatrimonialUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected" | "inactive"
  >("all");
  const [statusChangingId, setStatusChangingId] = useState<number | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [sendingReminderId, setSendingReminderId] = useState<number | null>(
    null,
  );
  const [dialog, setDialog] = useState<AdminDialogOptions | null>(null);

  const rowsPerPage = 10;

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getAdminToken();
      const authHeaders = token
        ? { Authorization: `Bearer ${token}` }
        : undefined;

      const response = await fetch(`${BACKEND_URL}/matrimonial-users`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        cache: "no-store",
      });

      let profiles: MatrimonialUser[] = [];

      let responseData: unknown;
      try {
        responseData = await response.json();
      } catch {
        throw new Error(
          `The matrimonial profiles endpoint returned an invalid response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        const errorPayload =
          responseData && typeof responseData === "object"
            ? (responseData as { message?: unknown })
            : null;
        const errorMessage = Array.isArray(errorPayload?.message)
          ? errorPayload.message.join(", ")
          : typeof errorPayload?.message === "string"
            ? errorPayload.message
            : `The matrimonial profiles request failed (HTTP ${response.status}).`;
        throw new Error(errorMessage);
      }

      if (!Array.isArray(responseData)) {
        throw new Error("The matrimonial profiles response has an invalid format.");
      }
      profiles = responseData as MatrimonialUser[];

      // The admin listing returns every Matrimony registration (all fields,
      // including email and mobile) directly from the Matrimony table.
      let profilesWithCounts = profiles;

      try {
        const countsResponse = await fetch(
          `${BACKEND_URL}/matrimonial-users/admin/request-counts`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...authHeaders,
            },
            cache: "no-store",
          }
        );

        if (countsResponse.status === 401) {
          profilesWithCounts = profilesWithCounts.map((profile) => ({
            ...profile,
            requests_sent: null,
            requests_sent_accepted: null,
            requests_received: null,
            requests_received_accepted: null,
          }));
        } else if (!countsResponse.ok) {
          profilesWithCounts = profilesWithCounts.map((profile) => ({
            ...profile,
            requests_sent: null,
            requests_sent_accepted: null,
            requests_received: null,
            requests_received_accepted: null,
          }));
        } else {
          const countsData: unknown = await countsResponse.json();
          if (!Array.isArray(countsData)) {
            throw new Error("The request counts response has an invalid format.");
          }

          const countsByProfileId = new Map<number, AdminRequestCount>();
          countsData.forEach((value: unknown) => {
            if (!value || typeof value !== "object") {
              throw new Error("The request counts response has an invalid entry.");
            }

            const count = value as Record<string, unknown>;
            if (
              typeof count.profile_id !== "number" ||
              typeof count.requests_sent !== "number" ||
              typeof count.requests_sent_accepted !== "number" ||
              typeof count.requests_received !== "number" ||
              typeof count.requests_received_accepted !== "number"
            ) {
              throw new Error("The request counts response has invalid totals.");
            }

            countsByProfileId.set(count.profile_id, {
              profile_id: count.profile_id,
              requests_sent: count.requests_sent,
              requests_sent_accepted: count.requests_sent_accepted,
              requests_received: count.requests_received,
              requests_received_accepted: count.requests_received_accepted,
            });
          });

          profilesWithCounts = profilesWithCounts.map((profile) => {
            const counts = countsByProfileId.get(profile.id);
            return {
              ...profile,
              requests_sent: counts?.requests_sent ?? 0,
              requests_sent_accepted: counts?.requests_sent_accepted ?? 0,
              requests_received: counts?.requests_received ?? 0,
              requests_received_accepted:
                counts?.requests_received_accepted ?? 0,
            };
          });
        }
      } catch (countsError) {
        console.error("Error fetching matrimonial request counts:", countsError);
        profilesWithCounts = profilesWithCounts.map((profile) => ({
          ...profile,
          requests_sent: null,
          requests_sent_accepted: null,
          requests_received: null,
          requests_received_accepted: null,
        }));
      }

      setUsers(profilesWithCounts);
      setCurrentPage(1);
    } catch (err) {
      console.error("Error fetching matrimonial users:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load matrimonial members. Please check the backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchUsers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const searchValue = search.toLowerCase().trim();

  const filteredUsers = users
    .filter((user) => {
      const gender = String(user.gender || "").trim().toLowerCase();
      const matchesGender =
        genderFilter === "all" ||
        (genderFilter === "male" && (gender === "male" || gender === "m")) ||
        (genderFilter === "female" && (gender === "female" || gender === "f"));

      if (!matchesGender) return false;

      const status = isPendingStatus(user.status)
        ? "pending"
        : user.status.trim().toLowerCase();
      if (statusFilter !== "all" && status !== statusFilter) return false;

      if (!searchValue) return true;

      return [
        String(user.id),
        user.name,
        user.surname,
        user.email,
        user.mobile,
        user.address,
        user.location,
        user.gotram,
        user.occupation,
        user.father_name,
        user.profile_category,
      ].some((value) =>
        (value || "").toLowerCase().includes(searchValue)
      );
    })
    .sort((first, second) =>
      Number(isPendingStatus(second.status)) -
      Number(isPendingStatus(first.status))
    );

  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage);

  const safeCurrentPage =
    totalPages > 0 ? Math.min(currentPage, totalPages) : 1;

  const indexOfFirstRow = (safeCurrentPage - 1) * rowsPerPage;
  const indexOfLastRow = Math.min(
    indexOfFirstRow + rowsPerPage,
    filteredUsers.length
  );

  const currentUsers = filteredUsers.slice(
    indexOfFirstRow,
    indexOfLastRow
  );

  const resetSearch = () => {
    setSearch("");
    setCurrentPage(1);
    setOpenMenuId(null);
  };

  const handleApprove = async (id: number) => {
    try {
      setApprovingId(id);
      setOpenMenuId(null);
      setError("");

      const token = getAdminToken();
      const response = await fetch(
        `${BACKEND_URL}/matrimonial-users/${id}/approve`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || `Failed to approve member (${response.status})`
        );
      }

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user.id === id
            ? {
                ...user,
                status: data?.data?.status || "Approved",
                approved_at:
                  data?.data?.approved_at || new Date().toISOString(),
                expiry_date: data?.data?.expiry_date ?? user.expiry_date,
              }
            : user
        )
      );

      setDialog({
        title: "Profile approved",
        message:
          "Matrimonial profile approved successfully. Please verify the approval email in your backend.",
        tone: "success",
      });
    } catch (err) {
      console.error("Approve member error:", err);
      setDialog({
        title: "Unable to approve profile",
        message:
          err instanceof Error
            ? err.message
            : "Failed to approve matrimonial profile.",
        tone: "error",
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleSetStatus = async (
    user: MatrimonialUser,
    status: "Approved" | "Rejected" | "Inactive" | "Pending"
  ) => {
    try {
      setStatusChangingId(user.id);
      setOpenMenuId(null);
      setError("");

      const token = getAdminToken();
      const response = await fetch(
        `${BACKEND_URL}/matrimonial-users/${user.id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || `Failed to update status (${response.status})`
        );
      }

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item.id === user.id
            ? {
                ...item,
                status: data?.data?.status || status,
                approved_at: data?.data?.approved_at ?? item.approved_at,
                expiry_date: data?.data?.expiry_date ?? item.expiry_date,
              }
            : item
        )
      );

      setDialog({
        title: "Status updated",
        message:
          data?.message ||
          `${user.name}'s matrimonial profile is now ${status}.`,
        tone: "success",
      });
    } catch (err) {
      console.error("Update matrimony status error:", err);
      setDialog({
        title: "Unable to update status",
        message:
          err instanceof Error
            ? err.message
            : "Failed to update the matrimonial profile status.",
        tone: "error",
      });
    } finally {
      setStatusChangingId(null);
    }
  };

  const handleSendReminder = async (user: MatrimonialUser) => {
    try {
      setSendingReminderId(user.id);
      setOpenMenuId(null);
      setError("");

      const token = getAdminToken();
      const response = await fetch(
        `${BACKEND_URL}/matrimonial-users/${user.id}/send-reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || `Failed to send reminder (${response.status})`,
        );
      }

      if (!data?.email_sent) {
        throw new Error(
          data?.message || "The reminder email could not be sent.",
        );
      }

      setDialog({
        title: "Reminder email sent",
        message: `The profile reminder was sent to ${user.email || `${user.name}'s registered email address`}.`,
        tone: "success",
      });
    } catch (err) {
      console.error("Send matrimony reminder error:", err);
      setDialog({
        title: "Unable to send reminder",
        message:
          err instanceof Error
            ? err.message
            : "Failed to send the matrimony profile reminder.",
        tone: "error",
      });
    } finally {
      setSendingReminderId(null);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    try {
      setDeletingId(id);
      setOpenMenuId(null);
      setError("");

      const token = getAdminToken();
      const response = await fetch(
        `${BACKEND_URL}/matrimonial-users/${id}`,
        {
          method: "DELETE",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : undefined,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || `Failed to delete member (${response.status})`
        );
      }

      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.id !== id)
      );

      // Keep the current page valid after deletion.
      const remainingCount = filteredUsers.length - 1;
      const newTotalPages = Math.ceil(remainingCount / rowsPerPage);

      setCurrentPage((page) =>
        Math.max(1, Math.min(page, newTotalPages || 1))
      );

      setDialog({
        title: "Profile deleted",
        message: `${name}'s matrimonial profile was deleted successfully.`,
        tone: "success",
      });
    } catch (err) {
      console.error("Delete member error:", err);
      setDialog({
        title: "Unable to delete profile",
        message:
          err instanceof Error
            ? err.message
            : "Failed to delete matrimonial profile.",
        tone: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const toggleMenu = (id: number) => {
    setOpenMenuId((current) => (current === id ? null : id));
  };

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "-";

    const formattedDate = new Date(date);

    if (Number.isNaN(formattedDate.getTime())) return date;

    return formattedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getPhotoUrl = (photo: string | null, name: string) => {
    const photoUrl = getStorageImageUrl(photo, BACKEND_URL);

    if (photoUrl) return photoUrl;

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      name || "Member"
    )}&background=f5f5f5&color=555555&bold=true`;
  };

  const getAge = (dateOfBirth: string | null | undefined) => {
    if (!dateOfBirth) return null;

    const [year, month, day] = dateOfBirth
      .slice(0, 10)
      .split("-")
      .map(Number);
    const birthDate = new Date(year, month - 1, day);

    if (
      !year ||
      !month ||
      !day ||
      birthDate.getFullYear() !== year ||
      birthDate.getMonth() !== month - 1 ||
      birthDate.getDate() !== day
    ) {
      return null;
    }

    const today = new Date();
    const age =
      today.getFullYear() -
      year -
      (today.getMonth() < month - 1 ||
      (today.getMonth() === month - 1 && today.getDate() < day)
        ? 1
        : 0);

    return age >= 0 ? age : null;
  };

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] bg-gray-50/80 px-3 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* PAGE HEADER */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Matrimonial Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor all registered matrimonial members.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-gray-200 bg-white p-1">
            {([
              ["all", "All"],
              ["male", "Males"],
              ["female", "Females"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setGenderFilter(value);
                  setCurrentPage(1);
                  setOpenMenuId(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  genderFilter === value
                    ? "bg-[#8B1E3F] text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Link
            href="/admin/matrimony/add"
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#8B1E3F] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#741934] sm:self-auto sm:px-4 sm:text-sm"
          >
            <FaPlus className="text-[10px]" />
            Add Matrimonial
          </Link>
        </div>
      </div>

      {/* MAIN CARD: KEEP OVERFLOW VISIBLE */}
      <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        {/* TABLE SEARCH */}
        <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="relative flex-1">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
                setOpenMenuId(null);
              }}
              placeholder="Search name, ID, email, phone, gotram or location..."
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50/80 pl-11 pr-10 text-sm text-gray-700 outline-none transition focus:border-gray-300 focus:bg-white focus:ring-4 focus:ring-gray-100"
            />

            {search && (
              <button
                type="button"
                onClick={resetSearch}
                title="Clear search"
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <FaTimes className="text-xs" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setCurrentPage(1);
              setOpenMenuId(null);
            }}
            aria-label="Filter by status"
            className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-gray-300 focus:ring-4 focus:ring-gray-100"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="inactive">Inactive</option>
          </select>

          <span className="text-xs text-gray-500 sm:text-right">
            {filteredUsers.length} of {users.length} members
          </span>
        </div>

        {/* ERROR */}
        {error && (
          <div className="px-4 py-4 sm:px-6">
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="mt-3 rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
            >
              Retry
            </button>
          </div>
        )}

        {/* TABLE */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1320px] border-collapse">
            <colgroup>
              <col className="w-[50px]" />
              <col className="w-[190px]" />
              <col className="w-[190px]" />
              <col className="w-[120px]" />
              <col className="w-[80px]" />
              <col className="w-[50px]" />
              <col className="w-[110px]" />
              <col className="w-[110px]" />
              <col className="w-[120px]" />
              <col className="w-[120px]" />
              <col className="w-[80px]" />
            </colgroup>

            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  S.No
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Name
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Email
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Mobile
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Gender
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Age
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Registered
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Sent / Accepted
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Received / Accepted
                </th>
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Status
                </th>
                <th className="px-3 py-3 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-3 py-12 text-center text-sm text-gray-500">
                    Loading matrimonial members...
                  </td>
                </tr>
              ) : currentUsers.length > 0 ? (
                currentUsers.map((user, rowIndex) => (
                  <tr
                    key={user.id}
                    className={`transition-colors hover:bg-gray-50 ${
                      openMenuId === user.id ? "relative z-20" : "relative z-0"
                    }`}
                  >
                    <td className="px-3 py-3 text-sm text-gray-600">
                      {indexOfFirstRow + rowIndex + 1}
                    </td>

                    {/* NAME */}
                    <td className="px-3 py-3 align-middle">
                      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <img
                          src={getPhotoUrl(
                            user.photo,
                            `${user.name} ${user.surname || ""}`
                          )}
                          alt={user.name}
                          className="h-7 w-7 shrink-0 rounded-full border border-gray-200 object-cover sm:h-9 sm:w-9"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src =
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                user.name || "Member"
                              )}&background=f5f5f5&color=555555`;
                          }}
                        />
                        <div className="min-w-0">
                          <p className="break-words text-xs font-semibold leading-tight text-gray-800">
                            {user.name} {user.surname || ""}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-400">
                            #{user.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* EMAIL */}
                    <td className="break-all px-3 py-3">
                      {user.email ? (
                        <a
                          href={`mailto:${user.email}`}
                          className="text-xs text-gray-600 hover:text-[#8B1E3F]"
                        >
                          {user.email}
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>

                    {/* PHONE */}
                    <td className="break-words px-3 py-3">
                      {user.mobile ? (
                        <a
                          href={`tel:${user.mobile}`}
                          className="text-xs text-gray-600 hover:text-[#8B1E3F]"
                        >
                          {user.mobile}
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>

                    {/* GENDER */}
                    <td className="px-3 py-3 text-sm text-gray-600">
                      {user.gender || "-"}
                    </td>

                    {/* AGE */}
                    <td className="px-3 py-3 text-sm text-gray-600">
                      {getAge(user.date_of_birth) ?? "-"}
                    </td>

                    {/* REGISTERED */}
                    <td className="px-3 py-3 text-xs text-gray-600">
                      {formatDate(user.registered_at || user.created_at)}
                    </td>

                    {/* REQUEST COUNTS */}
                    <td className="px-3 py-3 text-sm text-gray-600">
                      {user.requests_sent == null
                        ? "-"
                        : `${user.requests_sent}/${user.requests_sent_accepted ?? 0}`}
                    </td>
                    <td className="px-3 py-3 text-sm text-gray-600">
                      {user.requests_received == null
                        ? "-"
                        : `${user.requests_received}/${user.requests_received_accepted ?? 0}`}
                    </td>

                    {/* STATUS */}
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block max-w-full break-words rounded-full px-1.5 py-1 text-[9px] font-semibold leading-tight sm:px-2 sm:text-[10px] ${
                          isPendingStatus(user.status)
                            ? "bg-amber-50 text-amber-700"
                            : user.status.toLowerCase() === "approved"
                              ? "bg-green-50 text-green-700"
                              : user.status.toLowerCase() === "rejected"
                                ? "bg-red-50 text-red-700"
                                : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.status || "Pending"}
                      </span>

                      {user.expiry_date && (
                        <p className="mt-1 text-[9px] text-gray-400">
                          {formatDate(user.expiry_date)}
                        </p>
                      )}
                    </td>

                    {/* ACTIONS */}
                    <td className="relative px-3 py-3 text-center">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          title="Member actions"
                          aria-label={`Actions for ${user.name}`}
                          aria-expanded={openMenuId === user.id}
                          aria-haspopup="menu"
                          onClick={() => toggleMenu(user.id)}
                          disabled={
                            deletingId === user.id ||
                            approvingId === user.id ||
                            statusChangingId === user.id ||
                            sendingReminderId !== null
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-[#8B1E3F] disabled:opacity-50 sm:h-8 sm:w-8"
                        >
                          <FaEllipsisV className="text-xs" />
                        </button>

                        {openMenuId === user.id && (
                          <div
                            role="menu"
                            className="absolute right-0 top-full z-[100] mt-1 w-40 rounded-lg border border-gray-200 bg-white py-1 text-left shadow-xl"
                          >
                            {user.status?.trim().toLowerCase() !== "approved" && (
                              <button
                                type="button"
                                role="menuitem"
                                disabled={approvingId === user.id}
                                onClick={() => {
                                  const name =
                                    `${user.name} ${user.surname || ""}`.trim();
                                  setOpenMenuId(null);
                                  setDialog({
                                    title: "Approve matrimonial profile",
                                    message: `Approve the matrimonial profile for ${name}?`,
                                    confirmLabel: "Approve",
                                    onConfirm: () => {
                                      setDialog(null);
                                      void handleApprove(user.id);
                                    },
                                  });
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-green-50 disabled:opacity-50"
                              >
                                <FaCheck className="text-green-600" />
                                {approvingId === user.id
                                  ? "Approving..."
                                  : "Approve"}
                              </button>
                            )}

                            {(isPendingStatus(user.status) ||
                              user.status.trim().toLowerCase() === "approved") && (
                              <button
                                type="button"
                                role="menuitem"
                                disabled={statusChangingId === user.id}
                                onClick={() => {
                                  const name =
                                    `${user.name} ${user.surname || ""}`.trim();
                                  const pending = isPendingStatus(user.status);
                                  const nextStatus = pending
                                    ? "Rejected"
                                    : "Inactive";
                                  setOpenMenuId(null);
                                  setDialog({
                                    title: pending
                                      ? "Reject matrimonial profile"
                                      : "Deactivate matrimonial profile",
                                    message: pending
                                      ? `Reject ${name}'s profile? It will stay hidden and the user cannot log in.`
                                      : `Deactivate ${name}'s profile? It will be hidden from search and the user cannot log in.`,
                                    tone: "danger",
                                    confirmLabel: pending ? "Reject" : "Deactivate",
                                    onConfirm: () => {
                                      setDialog(null);
                                      void handleSetStatus(user, nextStatus);
                                    },
                                  });
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-amber-50 disabled:opacity-50"
                              >
                                <FaBan className="text-amber-600" />
                                {statusChangingId === user.id
                                  ? "Updating..."
                                  : isPendingStatus(user.status)
                                    ? "Reject"
                                    : "Deactivate"}
                              </button>
                            )}

                            <Link
                              role="menuitem"
                              href={`/admin/matrimony/view/${user.id}`}
                              onClick={() => setOpenMenuId(null)}
                              className="flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                            >
                              <FaEye className="text-gray-400" />
                              View
                            </Link>

                            <Link
                              role="menuitem"
                              href={`/admin/matrimony/edit/${user.id}`}
                              onClick={() => setOpenMenuId(null)}
                              className="flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                            >
                              <FaEdit className="text-gray-400" />
                              Edit
                            </Link>

                            <button
                              type="button"
                              role="menuitem"
                              disabled={sendingReminderId !== null}
                              onClick={() => void handleSendReminder(user)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 disabled:opacity-50"
                            >
                              <FaEnvelope className="text-blue-500" />
                              {sendingReminderId === user.id
                                ? "Sending..."
                                : "Send mail"}
                            </button>

                            <div className="my-1 border-t border-gray-100" />

                            <button
                              type="button"
                              role="menuitem"
                              disabled={deletingId === user.id}
                              onClick={() => {
                                const name =
                                  `${user.name} ${user.surname || ""}`.trim();
                                setOpenMenuId(null);
                                setDialog({
                                  title: "Delete matrimonial profile?",
                                  message:
                                    `Delete ${name}'s profile? This action cannot be undone.`,
                                  tone: "danger",
                                  confirmLabel: "Delete",
                                  onConfirm: () => {
                                    setDialog(null);
                                    void handleDelete(user.id, name);
                                  },
                                });
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <FaTrash />
                              {deletingId === user.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="px-3 py-12 text-center">
                    <FaUsers className="mx-auto mb-3 text-2xl text-gray-300" />
                    <p className="text-sm font-semibold text-gray-700">
                      No members found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Try another name, email or phone.
                    </p>
                    {search && (
                      <button
                        type="button"
                        onClick={resetSearch}
                        className="mt-3 text-xs font-semibold text-[#8B1E3F] hover:underline"
                      >
                        Clear search
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* SINGLE PAGINATION */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-[10px] text-gray-500 sm:text-xs">
            Showing{" "}
            <span className="font-semibold text-gray-700">
              {filteredUsers.length === 0 ? 0 : indexOfFirstRow + 1}
            </span>
            {" - "}
            <span className="font-semibold text-gray-700">
              {indexOfLastRow}
            </span>
            {" of "}
            <span className="font-semibold text-gray-700">
              {filteredUsers.length}
            </span>{" "}
            members
          </p>

          {totalPages > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => {
                  setCurrentPage((page) => Math.max(1, page - 1));
                  setOpenMenuId(null);
                }}
                className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[10px] text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-xs"
              >
                Previous
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              )
                .filter(
                  (page) =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - safeCurrentPage) <= 1
                )
                .map((page, index, pages) => (
                  <span key={page} className="flex items-center gap-1">
                    {index > 0 && page - pages[index - 1] > 1 && (
                      <span className="px-1 text-xs text-gray-400">
                        …
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(page);
                        setOpenMenuId(null);
                      }}
                      className={`h-7 min-w-7 rounded-md px-2 text-[10px] font-semibold transition sm:text-xs ${
                        safeCurrentPage === page
                          ? "bg-[#8B1E3F] text-white"
                          : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {page}
                    </button>
                  </span>
                ))}

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => {
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  );
                  setOpenMenuId(null);
                }}
                className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[10px] text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-xs"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </section>
      {dialog && (
        <AdminDialog
          {...dialog}
          busy={
            dialog.busy ||
            deletingId !== null ||
            approvingId !== null ||
            sendingReminderId !== null
          }
          onClose={() => setDialog(null)}
        />
      )}
    </main>  
  );
}
