"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Cropper, { type Area } from "react-easy-crop";

import { useRouter } from "next/navigation";
import AdminDialog, {
  type AdminDialogOptions,
} from "@/components/admin/AdminDialog";
import { REGISTRATION_POLICY } from "@/lib/matrimony-registrations";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

import {
  FaHeart,
  FaCheckCircle,
  FaTimes,
  FaChevronDown,
  FaSearch,
  FaUser,
  FaUsers,
  FaStar,
  FaHome,
  FaClipboardCheck,
  FaArrowLeft,
  FaArrowRight,
} from "react-icons/fa";

const preferredCountries: CountryCode[] = [
  "IN",
  "US",
  "GB",
  "AE",
  "CA",
  "AU",
  "SG",
  "SA",
  "QA",
  "KW",
  "OM",
];

const countryList: CountryCode[] = [
  ...preferredCountries,
  ...getCountries().filter(
    (country) => !preferredCountries.includes(country)
  ),
];

const PHOTO_MAX_SIZE = 5 * 1024 * 1024;
const CROPPED_PHOTO_SIZE = 512;

async function createCroppedPhoto(
  imageSource: string,
  cropArea: Area
): Promise<Blob> {
  const image = new Image();
  image.src = imageSource;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = CROPPED_PHOTO_SIZE;
  canvas.height = CROPPED_PHOTO_SIZE;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the cropped photo.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Your browser could not create the cropped photo."));
        }
      },
      "image/jpeg",
      0.9
    );
  });
}

/* =========================================================
   GOTRAM
========================================================= */

const gotramList = [
  "Aathreya",
  "Aswalayana",
  "Agasthya",
  "Bruhadashwah",
  "Bodayanah",
  "Baradwaja",
  "Bargava",
  "Chakrapani",
  "Chamarsanah",
  "Daalbyah",
  "Durvasah",
  "Devarathah",
  "Devavalkyah",
  "Gargyah",
  "Gruthsna Madah",
  "Gopakah",
  "Gowthama",
  "Harivalkya",
  "JadaBharatha",
  "Jatukarnah",
  "Jambasudhana",
  "Jarathaarkha",
  "Jaabilih",
  "Jabrih",
  "Jeevanthi",
  "Kanvah",
  "Kandarpa",
  "Kapila",
  "Kapeetha",
  "Kasyapa",
  "Kuthsah",
  "Koundinya",
  "Koushika",
  "Krishna",
  "Mandapala",
  "Manava",
  "Mareechi",
  "Markandeya",
  "Muniraja",
  "Mythreyah",
  "Mounala",
  "Mounjayanah",
  "Moudgalya",
  "Nanaka",
  "Naradah",
  "Netrapadah",
  "Ouchithya",
  "Parasparayanah",
  "Pallavah",
  "PavithraPranih",
  "Parasharya",
  "Pingala",
  "Pundareeka",
  "Poothimava",
  "Poundraka",
  "Poulasthya",
  "Pracheena",
  "Prabhatha",
  "RushyaSrunga",
  "Sharabangah",
  "Sharjgaravah",
  "Sandilya",
  "Sreevathsah",
  "Sreedharah",
  "Suklarushi",
  "Sowcheyah",
  "Sownaka",
  "Sathyah",
  "Sanathkumara",
  "Sanadanath",
  "Samvarthaka",
  "Sukanchana",
  "Sutheekshah",
  "Sundarah",
  "Suvarna",
  "Subramanyah",
  "Sowbarna",
  "Sowmyah",
  "Sowvarna",
  "Tharanih",
  "Thittirih",
  "Thaithrevah",
  "Uthkrushta",
  "Uttamouja",
  "Ugrasena",
  "Vatuka",
  "Vaarathanthu",
  "Varuna",
  "Vasista",
  "Vamadeva",
  "Vasudeva",
  "Vaayuvya",
  "Valmika",
  "Vishwaksenah",
  "Viswamithra",
  "Vishnuvrudha",
  "Virohithyah",
  "Vyana",
  "Yaskah",
  "Yagnavalkya",
  "Othar",
];

/* =========================================================
   NAKSHATRAM
========================================================= */

const nakshatramList = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Moola",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revathi",
];

/* =========================================================
   RASI
========================================================= */

const rasiList = [
  { value: "Mesha", label: "Mesha (Aries)" },
  { value: "Vrishabha", label: "Vrishabha (Taurus)" },
  { value: "Mithuna", label: "Mithuna (Gemini)" },
  { value: "Karka", label: "Karka (Cancer)" },
  { value: "Simha", label: "Simha (Leo)" },
  { value: "Kanya", label: "Kanya (Virgo)" },
  { value: "Tula", label: "Tula (Libra)" },
  { value: "Vrischika", label: "Vrischika (Scorpio)" },
  { value: "Dhanu", label: "Dhanu (Sagittarius)" },
  { value: "Makara", label: "Makara (Capricorn)" },
  { value: "Kumbha", label: "Kumbha (Aquarius)" },
  { value: "Meena", label: "Meena (Pisces)" },
];

/* =========================================================
   EDUCATION
========================================================= */

const educationList = [
  "10th",
  "Intermediate",
  "ITI",
  "Diploma",
  "B.A",
  "B.Com",
  "B.Sc",
  "B.Tech",
  "B.E",
  "BBA",
  "BCA",
  "M.A",
  "M.Com",
  "M.Sc",
  "M.Tech",
  "MBA",
  "MCA",
  "Ph.D",
  "Other",
];

/* =========================================================
   COLOR
========================================================= */

const colorList = [
  "Very Fair",
  "Fair",
  "Wheatish",
  "Wheatish Brown",
  "Brown",
  "Dark",
];

/* =========================================================
   PARENT OCCUPATION
========================================================= */

const parentOccupationList = [
  "Business",
  "Government Employee",
  "Private Employee",
  "Farmer",
  "Retired",
  "Self Employed",
  "Late",
  "Other",
];

/* =========================================================
   PROFILE CATEGORY
========================================================= */

const profileCategoryList = [
  {
    value: "Professional",
    label: "Professional",
  },
  {
    value: "Non-Technical",
    label: "Non-Technical",
  },
  {
    value: "Business",
    label: "Business",
  },
  {
    value: "Dearth",
    label: "Dearth",
  },
  {
    value: "Uncle",
    label: "Uncle",
  },
  {
    value: "General",
    label: "Others",
  },
];

/* =========================================================
   STEPS
   Every form field belongs to exactly one step.
========================================================= */

const steps = [
  { title: "Basic Details", icon: FaUser },
  { title: "Family", icon: FaUsers },
  { title: "Personal & Horoscope", icon: FaStar },
  { title: "Property & Preferences", icon: FaHome },
  { title: "Declaration", icon: FaClipboardCheck },
];

const stepFields: string[][] = [
  [
    "full_name",
    "surname",
    "gender",
    "mobile",
    "email",
    "father_name",
    "date_of_birth",
    "occupation",
    "gotram",
    "location",
    "member_photo",
    "password",
    "profile_category",
  ],
  [
    "mother_name",
    "father_gotram",
    "mother_gotram",
    "grandmother_gotram",
    "father_occupation",
    "mother_occupation",
    "family_status",
    "brother_married",
    "sister_married",
    "address",
  ],
  [
    "nakshatram",
    "padham",
    "rasi",
    "color",
    "height",
    "education",
    "annual_income",
    "physical_status",
    "marital_status",
    "number_of_children",
    "previous_marriage_conditions",
    "additional_details",
  ],
  ["property_details", "preferred_requirements"],
  [
    "area_volunteer_name",
    "area_volunteer_contact",
    "area_volunteer_position",
    "consent",
  ],
];

const LAST_STEP = steps.length - 1;

/* =========================================================
   COMMON CLASSES
========================================================= */

const inputClass =
  "mt-2 w-full h-12 border rounded-xl px-4 border-pink-200 outline-none focus:ring-2 focus:ring-pink-300 bg-white app:h-14 app:rounded-2xl app:border-[#b9a3a6] app:text-base app:text-gray-900 app:placeholder:text-[#8f7a7d] app:focus:border-[#800018] app:focus:ring-[#800018]/15";

const textareaClass =
  "mt-2 w-full border rounded-xl p-4 border-pink-200 outline-none focus:ring-2 focus:ring-pink-300 app:rounded-2xl app:border-[#b9a3a6] app:bg-white app:text-base app:text-gray-900 app:focus:border-[#800018] app:focus:ring-[#800018]/15";

const labelClass = "text-sm font-medium text-gray-700 app:text-[15px] app:font-bold app:text-gray-900";

/* =========================================================
   REQUIRED LABEL
========================================================= */

function FieldLabel({
  children,
  required = true,
}: {
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className={labelClass}>
      {children}
      {required && <span className="ml-1 font-bold text-red-600">*</span>}
    </label>
  );
}

/* =========================================================
   FIELD WRAPPER (label + input + hint + error)
========================================================= */

function Field({
  label,
  required = true,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
      {hint}
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   SECTION TITLE INSIDE A STEP
========================================================= */

function StepIntro({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="md:col-span-2 app:hidden">
      <h3 className="text-xl font-bold text-[#8B1E3F]">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
}

/* =========================================================
   BROTHER / SISTER BLOCK
========================================================= */

function SiblingBlock({
  title,
  noun,
  count,
  married,
  unmarried,
  onCount,
  onMarried,
}: {
  title: string;
  noun: "Brothers" | "Sisters";
  count: number;
  married: number;
  unmarried: number;
  onCount: (e: ChangeEvent<HTMLSelectElement>) => void;
  onMarried: (e: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <div className="md:col-span-2 rounded-2xl border border-pink-200 bg-pink-50/50 p-5">
      <h3 className="mb-4 text-lg font-bold text-[#8B1E3F]">{title}</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <FieldLabel>Number of {noun}</FieldLabel>
          <select
            value={count}
            onChange={onCount}
            required
            className={inputClass}
          >
            <option value="0">No {noun}</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
          </select>
        </div>

        {count > 0 && (
          <div>
            <FieldLabel>Married {noun}</FieldLabel>
            <select
              value={married}
              onChange={onMarried}
              required
              className={inputClass}
            >
              {Array.from({ length: count + 1 }, (_, index) => (
                <option key={index} value={index}>
                  {index}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-gray-500">
              Unmarried {noun}: <strong>{unmarried}</strong>
            </p>
          </div>
        )}
      </div>

      {count > 0 && (
        <div className="mt-4 rounded-xl border border-pink-200 bg-white px-4 py-3 text-sm text-gray-700">
          Total {noun}: <strong>{count}</strong>
          {" • "}
          Married: <strong>{married}</strong>
          {" • "}
          Unmarried: <strong>{unmarried}</strong>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SEARCHABLE GOTRAM SELECT
========================================================= */

function GotramSelect({
  name,
  label,
  value,
  onChange,
  required = true,
  error,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value);

  const wrapperRef = useRef<HTMLDivElement>(null);

  /* Keep search text synced with selected value */
  useEffect(() => {
    setSearch(value);
  }, [value]);

  /* Close dropdown when clicked outside */
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  /* Only values STARTING WITH typed letters are displayed */
  const searchText = search.trim().toLowerCase();

  const filteredGotram = gotramList.filter((gotram) =>
    gotram.toLowerCase().startsWith(searchText)
  );

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setOpen(true);
    onChange(e);
  };

  const handleSelect = (gotram: string) => {
    const syntheticEvent = {
      target: {
        name,
        value: gotram,
      },
    } as ChangeEvent<HTMLInputElement>;

    setSearch(gotram);
    setOpen(false);

    onChange(syntheticEvent);
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <FieldLabel required={required}>{label}</FieldLabel>

      <div className="relative">
        <FaSearch className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sm text-gray-400" />

        <input
          type="text"
          name={name}
          value={search}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
          placeholder="Search Gotram..."
          autoComplete="off"
          required={required}
          className={`${inputClass} pl-10 pr-10 ${
            error
              ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
              : ""
          }`}
        />

        <FaChevronDown
          className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-[100] mt-1 max-h-64 overflow-y-auto rounded-xl border border-pink-200 bg-white shadow-xl">
          {filteredGotram.length > 0 ? (
            filteredGotram.map((gotram) => (
              <button
                key={gotram}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(gotram)}
                className={`block w-full border-b border-gray-100 px-4 py-3 text-left text-sm last:border-b-0 hover:bg-pink-50 ${
                  value === gotram
                    ? "bg-pink-50 font-semibold text-[#8B1E3F]"
                    : "text-gray-700"
                }`}
              >
                {gotram}
              </button>
            ))
          ) : (
            <div className="px-4 py-4 text-center text-sm text-gray-500">
              No Gotram found starting with <strong>{search}</strong>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
      )}
    </div>
  );
}

/* =========================================================
   STEP INDICATOR
========================================================= */

function Stepper({
  current,
  onJump,
}: {
  current: number;
  onJump: (index: number) => void;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-1">
        {steps.map((item, index) => {
          const Icon = item.icon;
          const done = index < current;
          const active = index === current;

          return (
            <div key={item.title} className="flex flex-1 items-center">
              <button
                type="button"
                disabled={index > current}
                onClick={() => onJump(index)}
                className="flex flex-col items-center gap-2 disabled:cursor-default"
                aria-current={active ? "step" : undefined}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-base transition ${
                    done
                      ? "bg-green-500 text-white"
                      : active
                        ? "bg-gradient-to-r from-[#d81b60] to-[#f06292] text-white shadow-lg shadow-pink-200"
                        : "bg-pink-50 text-pink-300"
                  }`}
                >
                  {done ? <FaCheckCircle /> : <Icon />}
                </span>
                <span
                  className={`hidden text-center text-xs font-semibold md:block ${
                    active ? "text-[#8B1E3F]" : "text-gray-400"
                  }`}
                >
                  {item.title}
                </span>
              </button>

              {index < steps.length - 1 && (
                <div
                  className={`mx-1 h-1 flex-1 rounded-full md:-mt-6 ${
                    done ? "bg-green-400" : "bg-pink-100"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-center text-sm font-semibold text-[#8B1E3F] md:hidden">
        Step {current + 1} of {steps.length} · {steps[current].title}
      </p>
    </div>
  );
}

/** Installed app: step title, "Step 1 of 5" and slim bars. */
function AppStepper({
  current,
  onJump,
}: {
  current: number;
  onJump: (index: number) => void;
}) {
  return (
    <div className="mb-7">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-extrabold text-gray-900">{steps[current].title}</h2>
        <p className="shrink-0 text-[15px] text-gray-600">
          Step {current + 1} of {steps.length}
        </p>
      </div>
      <div className="mt-4 flex gap-2">
        {steps.map((item, index) => (
          <button
            key={item.title}
            type="button"
            disabled={index > current}
            onClick={() => onJump(index)}
            aria-label={`Step ${index + 1}: ${item.title}`}
            aria-current={index === current ? "step" : undefined}
            className={`h-2 flex-1 rounded-full transition disabled:cursor-default ${
              index <= current ? "bg-[#800018]" : "bg-[#f0d9dc]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   REGISTER PAGE
========================================================= */

export default function RegisterPage() {
  const router = useRouter();

  const BACKEND_URL = (
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"
  ).replace(/\/$/, "");

  const topRef = useRef<HTMLDivElement>(null);

  /* =========================================================
     STATE
  ========================================================= */

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [selectedCountry, setSelectedCountry] = useState<CountryCode>("IN");
  const [mobileNational, setMobileNational] = useState("");
  const [memberPhoto, setMemberPhoto] = useState<File | null>(null);
  const [memberPhotoPreview, setMemberPhotoPreview] = useState<string | null>(
    null
  );
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(
    null
  );
  const [savingCrop, setSavingCrop] = useState(false);
  const [showFemalePhonePopup, setShowFemalePhonePopup] = useState(false);

  useEffect(() => {
    if (!cropImage) return;
    return () => URL.revokeObjectURL(cropImage);
  }, [cropImage]);

  useEffect(() => {
    if (!memberPhotoPreview) return;
    return () => URL.revokeObjectURL(memberPhotoPreview);
  }, [memberPhotoPreview]);

  const [consent, setConsent] = useState(false);

  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    memberId?: string;
  }>({
    show: false,
    message: "",
    memberId: "",
  });
  const [dialog, setDialog] = useState<AdminDialogOptions | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showGreenToast = (message: string, matrimonialId?: string) => {
    setToast({
      show: true,
      message,
      memberId: matrimonialId || "",
    });

    setTimeout(() => {
      setToast({
        show: false,
        message: "",
        memberId: "",
      });
    }, 4000);
  };

  const [formData, setFormData] = useState({
    full_name: "",
    surname: "",
    mobile: "",
    email: "",
    gender: "",
    date_of_birth: "",
    occupation: "",
    gotram: "",
    location: "",
    profile_category: "Professional",
    password: "",

    // Marital details
    marital_status: "",
    number_of_children: "0",
    previous_marriage_conditions: "",

    // Physical and family details
    physical_status: "Normal",
    family_status: "",
    additional_details: "",

    father_name: "",
    mother_name: "",
    father_gotram: "",
    mother_gotram: "",
    grandmother_gotram: "",
    nakshatram: "",
    padham: "",
    rasi: "",
    color: "",
    height: "",
    education: "",
    annual_income: "",
    address: "",
    father_occupation: "",
    mother_occupation: "",
    brother_details: "",
    sister_details: "",
    property_details: "",
    preferred_requirements: "",
    area_volunteer_name: "",
    area_volunteer_contact: "",
    area_volunteer_position: "",
  });

  /* Brother / sister counts */
  const [brotherCount, setBrotherCount] = useState(0);
  const [sisterCount, setSisterCount] = useState(0);
  const [brotherMarried, setBrotherMarried] = useState(0);
  const [brotherUnmarried, setBrotherUnmarried] = useState(0);
  const [sisterMarried, setSisterMarried] = useState(0);
  const [sisterUnmarried, setSisterUnmarried] = useState(0);

  /* =========================================================
     HANDLERS
  ========================================================= */

  const handleChange = (
    e: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFieldErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  };

  const handleMobileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const nationalNumber = e.target.value.replace(/\D/g, "");
    const maxDigits = selectedCountry === "IN" ? 10 : 15;

    if (nationalNumber.length > maxDigits) return;

    setMobileNational(nationalNumber);

    if (!nationalNumber) {
      setFormData((previous) => ({ ...previous, mobile: "" }));
      setFieldErrors((previous) => ({
        ...previous,
        mobile: "Mobile number is required.",
      }));
      return;
    }

    const parsedNumber = parsePhoneNumberFromString(
      nationalNumber,
      selectedCountry
    );
    if (!parsedNumber?.isValid()) {
      setFormData((previous) => ({ ...previous, mobile: "" }));
      setFieldErrors((previous) => ({
        ...previous,
        mobile:
          selectedCountry === "IN"
            ? "Please enter a valid 10-digit Indian mobile number."
            : "Enter a valid mobile number for the selected country.",
      }));
      return;
    }

    setFormData((previous) => ({
      ...previous,
      mobile: parsedNumber.number,
    }));
    setFieldErrors((previous) => {
      if (!previous.mobile) return previous;
      const next = { ...previous };
      delete next.mobile;
      return next;
    });
  };

  const handleCountryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const country = e.target.value as CountryCode;
    setSelectedCountry(country);
    if (!mobileNational) {
      setFormData((previous) => ({ ...previous, mobile: "" }));
      setFieldErrors((previous) => {
        if (!previous.mobile) return previous;
        const next = { ...previous };
        delete next.mobile;
        return next;
      });
      return;
    }

    const parsedNumber = parsePhoneNumberFromString(mobileNational, country);
    if (!parsedNumber?.isValid()) {
      setFormData((previous) => ({ ...previous, mobile: "" }));
      setFieldErrors((previous) => ({
        ...previous,
        mobile:
          country === "IN"
            ? "Please enter a valid 10-digit Indian mobile number."
            : "Enter a valid mobile number for the selected country.",
      }));
      return;
    }

    setFormData((previous) => ({
      ...previous,
      mobile: parsedNumber.number,
    }));
    setFieldErrors((previous) => {
      if (!previous.mobile) return previous;
      const next = { ...previous };
      delete next.mobile;
      return next;
    });
  };

  const handleMemberPhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;

    setMemberPhoto(null);
    setMemberPhotoPreview(null);
    setCropImage(null);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((previous) => ({
        ...previous,
        member_photo: "Only JPG, PNG, and WEBP photos are allowed.",
      }));
      return;
    }

    if (file.size > PHOTO_MAX_SIZE) {
      setFieldErrors((previous) => ({
        ...previous,
        member_photo: "Photo must be 5 MB or smaller.",
      }));
      return;
    }

    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = imageUrl;
    try {
      await image.decode();
      if (image.naturalWidth < 256 || image.naturalHeight < 256) {
        URL.revokeObjectURL(imageUrl);
        setFieldErrors((previous) => ({
          ...previous,
          member_photo: "Photo must be at least 256 × 256 pixels.",
        }));
        return;
      }

      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setCropImage(imageUrl);
    } catch (error) {
      URL.revokeObjectURL(imageUrl);
      console.error("Unable to read selected matrimony photo:", error);
      setFieldErrors((previous) => ({
        ...previous,
        member_photo: "This photo could not be opened. Choose another image.",
      }));
    }
  };

  const handleCropComplete = async () => {
    if (!cropImage || !croppedAreaPixels || savingCrop) return;

    setSavingCrop(true);
    try {
      const croppedBlob = await createCroppedPhoto(
        cropImage,
        croppedAreaPixels
      );
      const croppedFile = new File([croppedBlob], "matrimony-photo.jpg", {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      setMemberPhoto(croppedFile);
      setMemberPhotoPreview(URL.createObjectURL(croppedFile));
      setCropImage(null);
      setFieldErrors((previous) => {
        if (!previous.member_photo) return previous;
        const next = { ...previous };
        delete next.member_photo;
        return next;
      });
    } catch (error) {
      console.error("Unable to crop matrimony photo:", error);
      setFieldErrors((previous) => ({
        ...previous,
        member_photo:
          error instanceof Error
            ? error.message
            : "Unable to crop this photo. Please try another image.",
      }));
    } finally {
      setSavingCrop(false);
    }
  };

  const getInputClass = (field: string) =>
    `${inputClass} ${
      fieldErrors[field]
        ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
        : ""
    }`;

  const getTextareaClass = (field: string) =>
    `${textareaClass} ${
      fieldErrors[field]
        ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-4 focus:ring-red-100"
        : ""
    }`;

  /* Brother / sister handlers */

  const handleBrotherCount = (e: ChangeEvent<HTMLSelectElement>) => {
    const count = Number(e.target.value);
    setBrotherCount(count);
    setBrotherMarried(0);
    setBrotherUnmarried(count);
  };

  const handleSisterCount = (e: ChangeEvent<HTMLSelectElement>) => {
    const count = Number(e.target.value);
    setSisterCount(count);
    setSisterMarried(0);
    setSisterUnmarried(count);
  };

  const handleBrotherMarried = (e: ChangeEvent<HTMLSelectElement>) => {
    const married = Number(e.target.value);
    if (married > brotherCount) return;
    setBrotherMarried(married);
    setBrotherUnmarried(brotherCount - married);
  };

  const handleSisterMarried = (e: ChangeEvent<HTMLSelectElement>) => {
    const married = Number(e.target.value);
    if (married > sisterCount) return;
    setSisterMarried(married);
    setSisterUnmarried(sisterCount - married);
  };

  /* =========================================================
     VALIDATION
  ========================================================= */

  const computeErrors = () => {
    const errors: Record<string, string> = {};
    const requiredFields: Array<[string, string]> = [
      ["full_name", "Full Name"],
      ["surname", "Surname"],
      ["father_name", "Father's Name"],
      ["mobile", "Mobile Number"],
      ["gender", "Gender"],
      ["email", "Email Address"],
      ["date_of_birth", "Date of Birth"],
      ["occupation", "Occupation"],
      ["gotram", "Gotram"],
      ["location", "Location"],
      ["password", "Password"],
      ["profile_category", "Profile Category"],
      ["mother_name", "Mother's Name"],
      ["father_gotram", "Father Gotram"],
      ["mother_gotram", "Mother Gotram"],
      ["grandmother_gotram", "Grand Mother Gotram"],
      ["father_occupation", "Father Details"],
      ["mother_occupation", "Mother Details"],
      ["family_status", "Family Status"],
      ["address", "Address"],
      ["nakshatram", "Nakshatram"],
      ["padham", "Nakshatram Padham"],
      ["rasi", "Rasi"],
      ["color", "Color"],
      ["height", "Height"],
      ["education", "Education"],
      ["annual_income", "Salary / Income"],
      ["marital_status", "Marital Status"],
      ["additional_details", "Additional Details"],
      ["property_details", "Property Details"],
      ["preferred_requirements", "Preferred Requirements"],
      ["area_volunteer_name", "Name"],
      ["area_volunteer_contact", "Contact Number"],
      ["area_volunteer_position", "Position of that Area"],
    ];

    for (const [field, label] of requiredFields) {
      const value = formData[field as keyof typeof formData];
      if (typeof value !== "string" || !value.trim()) {
        errors[field] = `Please enter ${label}.`;
      }
    }

    if (
      !["Never Married", "Divorced", "Awaiting Divorce"].includes(
        formData.marital_status
      )
    ) {
      errors.marital_status = "Please select a valid Marital Status.";
    }

    if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      errors.email = "Please enter a valid email address.";
    }

    if (
      formData.mobile &&
      !parsePhoneNumberFromString(mobileNational, selectedCountry)?.isValid()
    ) {
      errors.mobile = "Please enter a valid mobile number.";
    }

    if (!memberPhoto) {
      errors.member_photo = "Please upload a member photo.";
    }

    if (
      formData.password.trim().length > 0 &&
      formData.password.trim().length < 6
    ) {
      errors.password = "Password must contain at least 6 characters.";
    }

    if (
      formData.marital_status === "Divorced" ||
      formData.marital_status === "Awaiting Divorce"
    ) {
      if (
        formData.number_of_children === "" ||
        !Number.isInteger(Number(formData.number_of_children)) ||
        Number(formData.number_of_children) < 0
      ) {
        errors.number_of_children =
          "Please enter a valid Number of Children (0 or more).";
      }

      if (!formData.previous_marriage_conditions.trim()) {
        errors.previous_marriage_conditions =
          "Please enter Previous Marriage Conditions / Other Details.";
      }
    }

    if (brotherMarried + brotherUnmarried !== brotherCount) {
      errors.brother_married =
        "Please select the correct Married Brothers count.";
    }

    if (sisterMarried + sisterUnmarried !== sisterCount) {
      errors.sister_married =
        "Please select the correct Married Sisters count.";
    }

    if (!consent) {
      errors.consent =
        "Please accept the Declaration & Consent before submitting.";
    }

    return errors;
  };

  const focusField = (field: string) => {
    window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[name="${field}"]`)
        ?.focus();
    }, 60);
  };

  const scrollToTop = () => {
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  };

  /* =========================================================
     STEP NAVIGATION
  ========================================================= */

  const goNext = () => {
    const all = computeErrors();
    const mine: Record<string, string> = {};

    for (const key of stepFields[step]) {
      if (all[key]) mine[key] = all[key];
    }

    setFieldErrors((previous) => {
      const next = { ...previous };
      stepFields[step].forEach((key) => delete next[key]);
      return { ...next, ...mine };
    });

    const firstInvalid = stepFields[step].find((key) => mine[key]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    setStep((current) => Math.min(current + 1, LAST_STEP));
    scrollToTop();
  };

  const goBack = () => {
    setStep((current) => Math.max(current - 1, 0));
    scrollToTop();
  };

  const jumpTo = (index: number) => {
    if (index > step) return;
    setStep(index);
    scrollToTop();
  };

  /* =========================================================
     SUBMIT
  ========================================================= */

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    /* Pressing Enter on an earlier step just moves forward */
    if (step < LAST_STEP) {
      goNext();
      return;
    }

    const errors = computeErrors();
    setFieldErrors(errors);

    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      const firstStep = Math.min(
        ...errorKeys.map((key) =>
          stepFields.findIndex((fields) => fields.includes(key))
        )
      );
      const firstKey = stepFields[firstStep].find((key) => errors[key]);
      setStep(firstStep);
      scrollToTop();
      if (firstKey) focusField(firstKey);
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();

      formDataToSend.append("password", formData.password);

      if (memberPhoto) {
        formDataToSend.append("photo", memberPhoto);
      }

      const normalFields = {
        full_name: formData.full_name.trim(),
        surname: formData.surname.trim(),
        mobile: formData.mobile,
        email: formData.email.trim(),
        gender: formData.gender,
        date_of_birth: formData.date_of_birth,
        occupation: formData.occupation.trim(),
        gotram: formData.gotram.trim(),
        location: formData.location.trim(),
        profile_category: formData.profile_category,

        marital_status: formData.marital_status,

        number_of_children:
          formData.marital_status === "Never Married"
            ? "0"
            : formData.number_of_children,

        previous_marriage_conditions:
          formData.marital_status === "Divorced" ||
          formData.marital_status === "Awaiting Divorce"
            ? formData.previous_marriage_conditions.trim()
            : "",

        physical_status: formData.physical_status,
        family_status: formData.family_status,
        additional_details: formData.additional_details,

        father_name: formData.father_name.trim(),
        mother_name: formData.mother_name,
        father_gotram: formData.father_gotram.trim(),
        mother_gotram: formData.mother_gotram.trim(),
        grandmother_gotram: formData.grandmother_gotram.trim(),

        nakshatram: formData.nakshatram,
        padham: formData.padham,
        rasi: formData.rasi,
        color: formData.color,
        height: formData.height,
        education: formData.education,
        annual_income: formData.annual_income,
        address: formData.address,
        father_occupation: formData.father_occupation,
        mother_occupation: formData.mother_occupation,
        property_details: formData.property_details,
        preferred_requirements: formData.preferred_requirements,
      };

      Object.entries(normalFields).forEach(([key, value]) => {
        formDataToSend.append(key, String(value ?? ""));
      });

      /* Brother details */
      const brotherText =
        brotherCount === 0
          ? "No Brothers"
          : `${brotherCount} Brother${
              brotherCount > 1 ? "s" : ""
            } - Married: ${brotherMarried}, Unmarried: ${brotherUnmarried}`;

      formDataToSend.append("brother_details", brotherText);

      /* Sister details */
      const sisterText =
        sisterCount === 0
          ? "No Sisters"
          : `${sisterCount} Sister${
              sisterCount > 1 ? "s" : ""
            } - Married: ${sisterMarried}, Unmarried: ${sisterUnmarried}`;

      formDataToSend.append("sister_details", sisterText);

      /* Area volunteer */
      formDataToSend.append(
        "area_volunteer_name",
        formData.area_volunteer_name.trim()
      );
      formDataToSend.append(
        "area_volunteer_contact",
        formData.area_volunteer_contact.trim()
      );
      formDataToSend.append(
        "area_volunteer_position",
        formData.area_volunteer_position.trim()
      );

      /* Preference backend field names */
      formDataToSend.append(
        "preference_name",
        formData.area_volunteer_name.trim()
      );
      formDataToSend.append(
        "preference_phone",
        formData.area_volunteer_contact.trim()
      );
      formDataToSend.append(
        "preference_area",
        formData.area_volunteer_position.trim()
      );

      /* Consent */
      formDataToSend.append("consent", consent ? "true" : "false");

      const response = await fetch(`${BACKEND_URL}/matrimonial-users/register`, {
        method: "POST",
        body: formDataToSend,
      });

      const responseText = await response.text();
      let data: {
        success?: boolean;
        alreadyRegistered?: boolean;
        message?: string | string[];
        data?: {
          member_id?: string;
          matrimonial_member_id?: string;
        };
      };

      try {
        data = JSON.parse(responseText) as typeof data;
      } catch {
        console.error(
          "Registration server returned a non-JSON response:",
          response.status,
          responseText
        );
        throw new Error(
          `Registration server returned an unexpected response (HTTP ${response.status}). Please try again.`
        );
      }

      /* Success */
      if (response.ok && data.success) {
        const matrimonialId =
          data.data?.member_id || data.data?.matrimonial_member_id || "";

        showGreenToast(
          "Matrimonial registration successfully completed.",
          matrimonialId
        );

        setTimeout(() => {
          router.push("/register-success");
        }, 1800);

        return;
      }

      /* Already registered */
      if (data.alreadyRegistered) {
        setDialog({
          title: "Already registered",
          message: Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message ||
              "An account with this email address already exists. Please log in or reset your password.",
          tone: "error",
        });

        return;
      }

      /* Error */
      setDialog({
        title: "Registration failed",
        message: Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Registration failed. Please try again.",
        tone: "error",
      });
    } catch (error) {
      console.error("Registration Error:", error);

      setDialog({
        title: "Registration failed",
        message:
          error instanceof TypeError
            ? "Could not connect to the registration server. Please check your connection and try again."
            : error instanceof Error
              ? error.message
              : "An unexpected error occurred. Please try again.",
        tone: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     UI
  ========================================================= */

  return (
    <section className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#fffaf0] via-white to-white app:bg-none! app:bg-white">
      {/* ================= CROP MODAL ================= */}
      {cropImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6"
          onClick={() => {
            if (!savingCrop) setCropImage(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="matrimony-photo-crop-title"
            className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="matrimony-photo-crop-title"
              className="text-lg font-bold text-gray-900"
            >
              Crop your profile photo
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Drag and zoom to frame your photo. It will be saved as a square
              512 × 512 image.
            </p>

            <div className="relative mt-4 h-[min(60vh,24rem)] overflow-hidden rounded-xl bg-gray-900">
              <Cropper
                image={cropImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                minZoom={1}
                maxZoom={3}
                cropShape="rect"
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, areaPixels) =>
                  setCroppedAreaPixels(areaPixels)
                }
              />
            </div>

            <div className="mt-4 flex items-center gap-3 text-sm text-gray-700">
              <span className="shrink-0 font-medium">Zoom</span>
              <button
                type="button"
                aria-label="Zoom out"
                disabled={savingCrop || zoom <= 1}
                onClick={() =>
                  setZoom((current) =>
                    Math.max(1, Number((current - 0.1).toFixed(2)))
                  )
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-lg font-semibold disabled:opacity-40"
              >
                -
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                aria-label="Zoom profile photo"
                className="w-full accent-rose-600"
              />
              <span className="w-12 shrink-0 text-center text-xs text-gray-500">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={savingCrop || zoom >= 3}
                onClick={() =>
                  setZoom((current) =>
                    Math.min(3, Number((current + 0.1).toFixed(2)))
                  )
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-lg font-semibold disabled:opacity-40"
              >
                +
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={savingCrop}
                onClick={() => setCropImage(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingCrop || !croppedAreaPixels}
                onClick={() => void handleCropComplete()}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingCrop ? "Cropping..." : "Use This Photo"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ================= FEMALE PHONE POPUP ================= */}
      {showFemalePhonePopup && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowFemalePhonePopup(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="female-phone-notice-title"
            className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-600">
              !
            </div>
            <h2
              id="female-phone-notice-title"
              className="mt-4 text-center text-lg font-bold text-gray-900"
            >
              Important phone number notice
            </h2>
            <p className="mt-2 text-center text-sm leading-6 text-red-600">
              Female candidates must enter a parent&apos;s phone number only.
              Their own phone number is not allowed.
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => setShowFemalePhonePopup(false)}
              className="mt-5 w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white"
            >
              Confirm
            </button>
          </section>
        </div>
      )}

      {dialog && <AdminDialog {...dialog} onClose={() => setDialog(null)} />}

      {/* ================= GREEN TOAST ================= */}
      {toast.show && (
        <div className="fixed right-5 top-5 z-[9999] w-[calc(100%-40px)] max-w-md animate-[slideIn_0.3s_ease-out]">
          <div className="rounded-2xl border border-green-200 bg-white p-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
                <FaCheckCircle className="text-xl" />
              </div>

              <div className="flex-1">
                <p className="font-bold text-green-700">Success</p>

                <p className="mt-1 text-sm text-gray-700">{toast.message}</p>

                {toast.memberId && (
                  <p className="mt-1 text-sm font-bold text-[#8B1E3F]">
                    Matrimonial ID: {toast.memberId}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setToast({
                    show: false,
                    message: "",
                    memberId: "",
                  })
                }
                className="text-gray-400 transition hover:text-gray-700"
              >
                <FaTimes />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= BACKGROUND ================= */}
      <div className="absolute -left-56 top-20 h-[500px] w-[500px] rounded-full bg-pink-200/40 blur-[120px] app:hidden" />
      <div className="absolute -right-56 bottom-0 h-[500px] w-[500px] rounded-full bg-rose-200/40 blur-[120px] app:hidden" />
      <FaHeart className="absolute left-10 top-48 text-7xl text-pink-300 opacity-20 app:hidden" />
      <FaHeart className="absolute bottom-24 right-16 text-8xl text-rose-300 opacity-20 app:hidden" />

      {/* ================= MAIN CARD ================= */}
      <div className="relative z-10 flex justify-center px-4 py-6 sm:px-6 sm:py-8 app:px-6! app:pb-10! app:pt-0!">
        <div
          ref={topRef}
          className="w-full max-w-4xl scroll-mt-4 rounded-3xl border border-pink-100 bg-white/95 p-5 shadow-[0_20px_60px_rgba(233,30,99,0.12)] backdrop-blur sm:p-8 lg:p-10 app:rounded-none! app:border-0! app:bg-white! app:p-0! app:shadow-none! app:backdrop-blur-none!"
        >
          {/* HEADER (website) */}
          <div className="mb-4 text-center app:hidden">
            <h2 className="text-xl font-bold text-[#8B1E3F] sm:text-2xl">
              Matrimonial Biodata
            </h2>

            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              Complete your Matrimonial profile. Membership registration is
              separate.
            </p>
          </div>

          <div className="web-only">
            {/* Policy: one slim strip so the form starts higher. */}
            <div className="mb-5 grid gap-2 rounded-xl border border-[#a67816]/40 bg-[#fffaf0] px-3 py-2.5 sm:grid-cols-2 sm:gap-4">
              {[
                { mark: "99 days", text: REGISTRATION_POLICY.free },
                { mark: "+180 days", text: REGISTRATION_POLICY.extension },
              ].map((item) => (
                <div key={item.mark} className="flex items-start gap-2.5">
                  <span className="shrink-0 rounded-md border border-[#a67816] bg-white px-2 py-0.5 text-xs font-bold text-[#800018]">
                    {item.mark}
                  </span>
                  <p className="text-xs leading-5 text-gray-700">{item.text}</p>
                </div>
              ))}
            </div>
            <Stepper current={step} onJump={jumpTo} />
          </div>

          {/* POLICY + STEPPER (installed app) */}
          <div className="app-only">
            <div className="mb-6 grid grid-cols-2 border-b border-gray-200 py-5">
              <div className="pr-4">
                <p className="text-xl font-extrabold leading-none text-[#800018]">99 days</p>
                <p className="mt-1.5 text-[13px] leading-snug text-gray-600">{REGISTRATION_POLICY.free}</p>
              </div>
              <div className="border-l border-[#e3cfd2] pl-4">
                <p className="text-xl font-extrabold leading-none text-[#800018]">+180 days</p>
                <p className="mt-1.5 text-[13px] leading-snug text-gray-600">{REGISTRATION_POLICY.extension}</p>
              </div>
            </div>
            <AppStepper current={step} onJump={jumpTo} />
          </div>

          {/* FORM */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-5 md:grid-cols-2"
          >
            {/* =====================================================
                STEP 1 — BASIC DETAILS
            ===================================================== */}
            {step === 0 && (
              <>
                <StepIntro title="Basic Details" />

                <Field label="Full Name" error={fieldErrors.full_name}>
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Enter Full Name"
                    required
                    className={getInputClass("full_name")}
                  />
                </Field>

                <Field label="Surname" error={fieldErrors.surname}>
                  <input
                    type="text"
                    name="surname"
                    value={formData.surname}
                    onChange={handleChange}
                    placeholder="Enter Surname"
                    required
                    className={getInputClass("surname")}
                  />
                </Field>

                <Field label="Gender" error={fieldErrors.gender}>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={(event) => {
                      handleChange(event);
                      setShowFemalePhonePopup(event.target.value === "Female");
                    }}
                    required
                    className={getInputClass("gender")}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Transgender">Transgender</option>
                  </select>
                </Field>

                <Field
                  label="Mobile Number"
                  error={fieldErrors.mobile}
                  hint={
                    <>
                      <p className="mt-1 text-xs text-gray-500">
                        Calling code: +{getCountryCallingCode(selectedCountry)}
                      </p>
                      {formData.gender === "Female" && (
                        <p className="mt-2 text-sm font-semibold text-red-600">
                          Female candidates must enter a parent&apos;s phone
                          number only. Their own phone number is not allowed.
                        </p>
                      )}
                    </>
                  }
                >
                  <div className="mt-1 flex w-full min-w-0 items-stretch gap-2">
                    <div className="w-[125px] shrink-0 sm:w-[150px]">
                      <select
                        value={selectedCountry}
                        onChange={handleCountryChange}
                        aria-label="Country calling code"
                        className={`${getInputClass(
                          "mobile"
                        )} h-11 w-full min-w-0 cursor-pointer px-2 text-sm`}
                      >
                        {countryList.map((country) => (
                          <option key={country} value={country}>
                            {country} (+{getCountryCallingCode(country)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 flex-1">
                      <input
                        type="tel"
                        name="mobile"
                        value={mobileNational}
                        onChange={handleMobileChange}
                        placeholder={
                          selectedCountry === "IN"
                            ? "Enter 10-digit mobile number"
                            : "Enter phone number"
                        }
                        autoComplete="tel-national"
                        inputMode="numeric"
                        maxLength={selectedCountry === "IN" ? 10 : 15}
                        required
                        className={`${getInputClass(
                          "mobile"
                        )} h-11 w-full min-w-0 px-3`}
                      />
                    </div>
                  </div>
                </Field>

                <Field label="Email Address" error={fieldErrors.email}>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter Email Address"
                    autoComplete="email"
                    required
                    className={getInputClass("email")}
                  />
                </Field>

                <Field label="Father Name" error={fieldErrors.father_name}>
                  <input
                    type="text"
                    name="father_name"
                    value={formData.father_name}
                    onChange={handleChange}
                    placeholder="Enter Father Name"
                    required
                    className={getInputClass("father_name")}
                  />
                </Field>

                <Field label="Date of Birth" error={fieldErrors.date_of_birth}>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    max={new Date().toISOString().split("T")[0]}
                    required
                    className={getInputClass("date_of_birth")}
                  />
                </Field>

                <Field label="Occupation" error={fieldErrors.occupation}>
                  <input
                    type="text"
                    name="occupation"
                    value={formData.occupation}
                    onChange={handleChange}
                    placeholder="Enter Occupation"
                    required
                    className={getInputClass("occupation")}
                  />
                </Field>

                <GotramSelect
                  name="gotram"
                  label="Gotram"
                  value={formData.gotram}
                  onChange={handleChange}
                  required
                  error={fieldErrors.gotram}
                />

                <Field label="Location" error={fieldErrors.location}>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Enter Location"
                    required
                    className={getInputClass("location")}
                  />
                </Field>

                <Field
                  label="Profile Category"
                  error={fieldErrors.profile_category}
                >
                  <select
                    name="profile_category"
                    value={formData.profile_category}
                    onChange={handleChange}
                    required
                    className={getInputClass("profile_category")}
                  >
                    <option value="">Select Category</option>

                    {profileCategoryList.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Member Photo"
                  className="md:col-span-2"
                  error={fieldErrors.member_photo}
                  hint={
                    <>
                      <p className="mt-1 text-xs text-gray-500">
                        JPG, PNG, or WEBP up to 5 MB. You can crop and preview
                        your photo before submitting.
                      </p>
                      {memberPhotoPreview && (
                        <div className="mt-4 flex items-center gap-4 rounded-xl border border-pink-100 bg-pink-50/50 p-3">
                          <img
                            src={memberPhotoPreview}
                            alt="Cropped profile photo preview"
                            className="h-20 w-20 rounded-lg border border-pink-100 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-800">
                              Photo ready
                            </p>
                            <p className="mt-1 truncate text-xs text-gray-500">
                              {memberPhoto?.name}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  }
                >
                  <input
                    type="file"
                    name="member_photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleMemberPhotoChange}
                    className={`${getInputClass(
                      "member_photo"
                    )} file:mr-4 file:rounded-lg file:border-0 file:bg-pink-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#8B1E3F]`}
                  />
                </Field>

                <Field
                  label="Password"
                  className="md:col-span-2"
                  error={fieldErrors.password}
                  hint={
                    <p className="mt-2 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-sm font-medium text-green-800">
                      <FaCheckCircle className="mt-0.5 shrink-0 text-green-600" />
                      Use this password with your registered email to log in
                      after admin approval.
                    </p>
                  }
                >
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    minLength={6}
                    autoComplete="new-password"
                    required
                    className={getInputClass("password")}
                  />
                </Field>
              </>
            )}

            {/* =====================================================
                STEP 2 — FAMILY
            ===================================================== */}
            {step === 1 && (
              <>
                <StepIntro title="Family Details" />

                <Field label="Mother's Name" error={fieldErrors.mother_name}>
                  <input
                    type="text"
                    name="mother_name"
                    value={formData.mother_name}
                    onChange={handleChange}
                    placeholder="Mother's Name"
                    required
                    className={getInputClass("mother_name")}
                  />
                </Field>

                <GotramSelect
                  name="father_gotram"
                  label="Father Gotram"
                  value={formData.father_gotram}
                  onChange={handleChange}
                  required
                  error={fieldErrors.father_gotram}
                />

                <GotramSelect
                  name="mother_gotram"
                  label="Mother Gotram"
                  value={formData.mother_gotram}
                  onChange={handleChange}
                  required
                  error={fieldErrors.mother_gotram}
                />

                <GotramSelect
                  name="grandmother_gotram"
                  label="Grand Mother Gotram"
                  value={formData.grandmother_gotram}
                  onChange={handleChange}
                  required
                  error={fieldErrors.grandmother_gotram}
                />

                <Field
                  label="Father Details"
                  error={fieldErrors.father_occupation}
                >
                  <select
                    name="father_occupation"
                    value={formData.father_occupation}
                    onChange={handleChange}
                    required
                    className={getInputClass("father_occupation")}
                  >
                    <option value="">Select Father Details</option>

                    {parentOccupationList.map((occupation) => (
                      <option key={occupation} value={occupation}>
                        {occupation}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Mother Details"
                  error={fieldErrors.mother_occupation}
                >
                  <select
                    name="mother_occupation"
                    value={formData.mother_occupation}
                    onChange={handleChange}
                    required
                    className={getInputClass("mother_occupation")}
                  >
                    <option value="">Select Mother Details</option>

                    <option value="Homemaker">Homemaker</option>

                    {parentOccupationList.map((occupation) => (
                      <option key={occupation} value={occupation}>
                        {occupation}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Family Status"
                  error={fieldErrors.family_status}
                  className="md:col-span-2"
                >
                  <select
                    name="family_status"
                    value={formData.family_status}
                    onChange={handleChange}
                    required
                    className={getInputClass("family_status")}
                  >
                    <option value="">Select Family Status</option>
                    <option value="Middle Class">Middle Class</option>
                    <option value="Upper Middle Class">
                      Upper Middle Class
                    </option>
                    <option value="Rich">Rich</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>

                <SiblingBlock
                  title="Brother Details"
                  noun="Brothers"
                  count={brotherCount}
                  married={brotherMarried}
                  unmarried={brotherUnmarried}
                  onCount={handleBrotherCount}
                  onMarried={handleBrotherMarried}
                />

                <SiblingBlock
                  title="Sister Details"
                  noun="Sisters"
                  count={sisterCount}
                  married={sisterMarried}
                  unmarried={sisterUnmarried}
                  onCount={handleSisterCount}
                  onMarried={handleSisterMarried}
                />

                <Field
                  label="Address"
                  error={fieldErrors.address}
                  className="md:col-span-2"
                >
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Full Address"
                    rows={3}
                    required
                    className={getTextareaClass("address")}
                  />
                </Field>
              </>
            )}

            {/* =====================================================
                STEP 3 — PERSONAL & HOROSCOPE
            ===================================================== */}
            {step === 2 && (
              <>
                <StepIntro title="Personal & Horoscope Details" />

                <Field label="Nakshatram" error={fieldErrors.nakshatram}>
                  <select
                    name="nakshatram"
                    value={formData.nakshatram}
                    onChange={handleChange}
                    required
                    className={getInputClass("nakshatram")}
                  >
                    <option value="">Select Nakshatram</option>

                    {nakshatramList.map((nakshatram) => (
                      <option key={nakshatram} value={nakshatram}>
                        {nakshatram}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Nakshatram Padham" error={fieldErrors.padham}>
                  <select
                    name="padham"
                    value={formData.padham}
                    onChange={handleChange}
                    required
                    className={getInputClass("padham")}
                  >
                    <option value="">Select Padham</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                  </select>
                </Field>

                <Field label="Rasi" error={fieldErrors.rasi}>
                  <select
                    name="rasi"
                    value={formData.rasi}
                    onChange={handleChange}
                    required
                    className={getInputClass("rasi")}
                  >
                    <option value="">Select Rasi</option>

                    {rasiList.map((rasi) => (
                      <option key={rasi.value} value={rasi.value}>
                        {rasi.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Color" error={fieldErrors.color}>
                  <select
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                    required
                    className={getInputClass("color")}
                  >
                    <option value="">Select Color</option>

                    {colorList.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Height" error={fieldErrors.height}>
                  <input
                    type="text"
                    name="height"
                    value={formData.height}
                    onChange={handleChange}
                    placeholder="Example: 5.6"
                    required
                    className={getInputClass("height")}
                  />
                </Field>

                <Field label="Education" error={fieldErrors.education}>
                  <select
                    name="education"
                    value={formData.education}
                    onChange={handleChange}
                    required
                    className={getInputClass("education")}
                  >
                    <option value="">Select Education</option>

                    {educationList.map((education) => (
                      <option key={education} value={education}>
                        {education}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Salary / Income"
                  error={fieldErrors.annual_income}
                >
                  <input
                    type="text"
                    name="annual_income"
                    value={formData.annual_income}
                    onChange={handleChange}
                    placeholder="Annual Income"
                    required
                    className={getInputClass("annual_income")}
                  />
                </Field>

                <Field
                  label="Physical Status"
                  error={fieldErrors.physical_status}
                >
                  <select
                    name="physical_status"
                    value={formData.physical_status}
                    onChange={handleChange}
                    required
                    className={getInputClass("physical_status")}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Physically Handicapped">
                      Physically Handicapped
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </Field>

                <Field
                  label="Marital Status"
                  error={fieldErrors.marital_status}
                  className="md:col-span-2"
                >
                  <select
                    name="marital_status"
                    value={formData.marital_status}
                    onChange={(e) => {
                      const status = e.target.value;

                      setFormData((prev) => ({
                        ...prev,
                        marital_status: status,
                        ...(status === "Never Married"
                          ? {
                              number_of_children: "0",
                              previous_marriage_conditions: "",
                            }
                          : {}),
                      }));

                      setFieldErrors((previous) => {
                        if (!previous.marital_status) return previous;
                        const next = { ...previous };
                        delete next.marital_status;
                        return next;
                      });
                    }}
                    required
                    className={getInputClass("marital_status")}
                  >
                    <option value="">Select Marital Status</option>
                    <option value="Never Married">Never Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Awaiting Divorce">Awaiting Divorce</option>
                  </select>
                </Field>

                {(formData.marital_status === "Divorced" ||
                  formData.marital_status === "Awaiting Divorce") && (
                  <div className="md:col-span-2 rounded-2xl border border-pink-200 bg-pink-50/60 p-5 sm:p-6">
                    <h3 className="text-lg font-bold text-[#8B1E3F]">
                      Previous Marriage Details
                    </h3>

                    <p className="mt-1 text-sm text-gray-600">
                      Please provide details about your previous marriage.
                    </p>

                    <div className="mt-4 grid gap-5 md:grid-cols-2">
                      <Field
                        label="Number of Children"
                        error={fieldErrors.number_of_children}
                      >
                        <select
                          name="number_of_children"
                          value={formData.number_of_children}
                          onChange={handleChange}
                          required
                          className={getInputClass("number_of_children")}
                        >
                          <option value="0">0 - No Children</option>
                          <option value="1">1 Child</option>
                          <option value="2">2 Children</option>
                          <option value="3">3 Children</option>
                          <option value="4">4 Children</option>
                          <option value="5">5 or More Children</option>
                        </select>
                      </Field>

                      <Field
                        label="Previous Marriage Conditions / Other Details"
                        className="md:col-span-2"
                        error={fieldErrors.previous_marriage_conditions}
                        hint={
                          <p className="mt-1 text-right text-xs text-gray-500">
                            {formData.previous_marriage_conditions.length}/1000
                            characters
                          </p>
                        }
                      >
                        <textarea
                          name="previous_marriage_conditions"
                          value={formData.previous_marriage_conditions}
                          onChange={handleChange}
                          rows={4}
                          maxLength={1000}
                          placeholder="Enter previous marriage conditions or other details, if any..."
                          required
                          className={`${getTextareaClass(
                            "previous_marriage_conditions"
                          )} resize-y`}
                        />
                      </Field>
                    </div>
                  </div>
                )}

                <Field
                  label="Additional Details"
                  className="md:col-span-2"
                  error={fieldErrors.additional_details}
                  hint={
                    <p className="mt-1 text-right text-xs text-gray-500">
                      {formData.additional_details.length}/2000 characters
                    </p>
                  }
                >
                  <textarea
                    name="additional_details"
                    value={formData.additional_details}
                    onChange={handleChange}
                    rows={4}
                    maxLength={2000}
                    placeholder="Enter any additional profile or family details..."
                    required
                    className={`${getTextareaClass(
                      "additional_details"
                    )} resize-y`}
                  />
                </Field>
              </>
            )}

            {/* =====================================================
                STEP 4 — PROPERTY & PREFERENCES
            ===================================================== */}
            {step === 3 && (
              <>
                <StepIntro title="Property & Preferences" />

                <Field
                  label="Property Details"
                  error={fieldErrors.property_details}
                >
                  <textarea
                    name="property_details"
                    value={formData.property_details}
                    onChange={handleChange}
                    placeholder="Property Details"
                    rows={5}
                    required
                    className={getTextareaClass("property_details")}
                  />
                </Field>

                <Field
                  label="Preferred Requirements"
                  error={fieldErrors.preferred_requirements}
                >
                  <textarea
                    name="preferred_requirements"
                    value={formData.preferred_requirements}
                    onChange={handleChange}
                    placeholder="Partner Requirements"
                    rows={5}
                    required
                    className={getTextareaClass("preferred_requirements")}
                  />
                </Field>
              </>
            )}

            {/* =====================================================
                STEP 5 — DECLARATION
            ===================================================== */}
            {step === 4 && (
              <div className="md:col-span-2">
                <div className="rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-50 via-white to-rose-50 p-5 shadow-sm sm:p-7">
                  {/* SERVICE MOTTO */}
                  <div className="mb-7 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#800018] px-6 py-3 text-lg font-bold text-white shadow">
                      <FaHeart className="text-pink-200" />
                      SERVICE IS OUR MOTTO
                    </div>
                  </div>

                  {/* DECLARATION */}
                  <div className="rounded-2xl border border-pink-200 bg-white p-5 sm:p-6">
                    <h3 className="mb-4 text-xl font-bold text-rose-800 sm:text-2xl">
                      Matrimonial Registration – Declaration
                    </h3>

                    <div className="space-y-4 text-sm leading-7 text-gray-700 sm:text-base">
                      <p>
                        I/We solemnly declare that the input data given by us
                        in the matrimonial biodata submitted by us/me are true
                        to the best of our/my knowledge and belief for our/my
                        marriage alliance and will hope the well blessings from
                        our Aarya Vysya Goddess{" "}
                        <strong className="text-rose-700">
                          Shree VASAVI KANYAKA PARAMESHWARI AMMAVARU.
                        </strong>
                      </p>

                      <p>
                        This matrimonial website will hope long live and
                        sustain with your wholehearted and kind support to
                        maintain safety and accountability to all of our
                        unmarried youth community and well-married couples to
                        enhance the Vysya community.
                      </p>
                    </div>
                  </div>

                  {/* SERVICE & REGISTRATION */}
                  <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-pink-200 bg-white p-5">
                      <h4 className="mb-3 text-lg font-bold text-rose-800">
                        SERVICE IS OUR MOTTO
                      </h4>

                      <p className="text-sm leading-7 text-gray-700 sm:text-base">
                        Our service is dedicated to supporting the Arya Vysya
                        community and helping eligible members connect for
                        suitable matrimonial alliances in a safe and
                        responsible environment.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-pink-200 bg-white p-5">
                      <h4 className="mb-3 text-lg font-bold text-rose-800">
                        FREE REGISTRATION
                      </h4>

                      <p className="text-sm leading-7 text-gray-700 sm:text-base">
                        Registration is free and valid for up to{" "}
                        <strong className="text-rose-700">99 days</strong>.
                      </p>

                      <p className="mt-2 text-sm leading-7 text-gray-700 sm:text-base">
                        Registration may be extended by{" "}
                        <strong className="text-rose-700">180 days</strong>{" "}
                        with volunteer contribution in three digits.
                      </p>
                    </div>
                  </div>

                  {/* SAFETY & SUPPORT */}
                  <div className="mt-6 rounded-2xl border border-pink-200 bg-white p-5 sm:p-6">
                    <h4 className="mb-3 text-lg font-bold text-rose-800">
                      Safe, Support & Good Connectivity
                    </h4>

                    <p className="text-sm leading-7 text-gray-700 sm:text-base">
                      We abide by registration formalities and safety measures
                      for the potential growth and sustainability of this
                      website.
                    </p>

                    <p className="mt-3 text-sm leading-7 text-gray-700 sm:text-base">
                      Please submit the details of any known volunteer/person
                      from your area who can support our community matrimonial
                      services.
                    </p>
                  </div>

                  {/* AREA VOLUNTEER DETAILS */}
                  <div className="mt-6 rounded-2xl border-2 border-rose-200 bg-white p-5 sm:p-6">
                    <div className="mb-2 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100">
                        <FaHeart className="text-rose-700" />
                      </div>

                      <h4 className="text-xl font-bold text-rose-800 sm:text-2xl">
                        Your Reference Details
                      </h4>
                    </div>

                    <p className="mb-5 text-sm leading-6 text-gray-600 sm:text-base">
                      Please provide the details of any known person from your
                      area who can support and help our community matrimonial
                      services.
                    </p>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                      <Field
                        label="Name"
                        error={fieldErrors.area_volunteer_name}
                      >
                        <input
                          type="text"
                          name="area_volunteer_name"
                          value={formData.area_volunteer_name}
                          onChange={handleChange}
                          placeholder="Enter Name"
                          required
                          className={getInputClass("area_volunteer_name")}
                        />
                      </Field>

                      <Field
                        label="Contact Number"
                        error={fieldErrors.area_volunteer_contact}
                      >
                        <input
                          type="tel"
                          name="area_volunteer_contact"
                          value={formData.area_volunteer_contact}
                          onChange={handleChange}
                          placeholder="Enter Contact Number"
                          maxLength={10}
                          inputMode="numeric"
                          required
                          className={getInputClass("area_volunteer_contact")}
                        />
                      </Field>

                      <Field
                        label="Position of that Area"
                        error={fieldErrors.area_volunteer_position}
                      >
                        <input
                          type="text"
                          name="area_volunteer_position"
                          value={formData.area_volunteer_position}
                          onChange={handleChange}
                          placeholder="e.g. Area Volunteer / Sangham Representative"
                          required
                          className={getInputClass("area_volunteer_position")}
                        />
                      </Field>
                    </div>
                  </div>
                </div>

                {/* CONSENT */}
                <div
                  className={`mt-5 rounded-2xl border-2 p-5 transition ${
                    consent
                      ? "border-green-300 bg-green-50"
                      : "border-rose-300 bg-rose-50"
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      name="consent"
                      checked={consent}
                      aria-invalid={Boolean(fieldErrors.consent)}
                      onChange={(e) => {
                        setConsent(e.target.checked);
                        setFieldErrors((previous) => {
                          if (!previous.consent) return previous;
                          const next = { ...previous };
                          delete next.consent;
                          return next;
                        });
                      }}
                      required
                      className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-rose-700"
                    />

                    <span className="text-sm font-medium leading-6 text-gray-800 sm:text-base">
                      I/We hereby confirm that I/We have read, understood and
                      accepted the above declaration and agree to provide
                      my/our consent for registration on this matrimonial
                      website.
                      <span className="ml-1 font-bold text-red-600">*</span>
                    </span>
                  </label>

                  {!consent ? (
                    <p className="ml-8 mt-3 text-xs text-red-600 sm:text-sm">
                      Please accept the declaration by selecting the tick mark
                      before submitting the registration.
                    </p>
                  ) : (
                    <p className="ml-8 mt-3 flex items-center gap-2 text-xs font-medium text-green-700 sm:text-sm">
                      <FaCheckCircle />
                      Consent accepted successfully.
                    </p>
                  )}
                  {fieldErrors.consent && (
                    <p className="ml-8 mt-1 text-xs font-medium text-red-600">
                      {fieldErrors.consent}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* =====================================================
                NAVIGATION
            ===================================================== */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-pink-100 pt-6 md:col-span-2 app:mt-2! app:border-t-0! app:pt-2!">
              {step > 0 ? (
                <button
                  key="back"
                  type="button"
                  onClick={goBack}
                  disabled={loading}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border border-pink-200 bg-white px-5 text-sm font-semibold text-[#8B1E3F] transition hover:bg-pink-50 disabled:opacity-60 app:h-14 app:rounded-2xl app:border-2 app:border-[#800018] app:text-base app:font-bold app:text-[#800018]"
                >
                  <FaArrowLeft className="text-xs" />
                  Back
                </button>
              ) : (
                <span className="app:hidden" />
              )}

              {step < LAST_STEP ? (
                <button
                  key="next"
                  type="button"
                  onClick={goNext}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d81b60] via-[#e91e63] to-[#f06292] px-8 text-sm font-semibold text-white shadow-md transition hover:shadow-xl app:h-14 app:flex-1 app:rounded-2xl app:text-lg app:font-bold app:shadow-none"
                >
                  Next
                  <FaArrowRight className="text-xs app:hidden" />
                </button>
              ) : (
                <button
                  key="submit"
                  type="submit"
                  disabled={loading}
                  className="h-12 flex-1 rounded-xl bg-gradient-to-r from-[#d81b60] via-[#e91e63] to-[#f06292] px-6 text-sm font-semibold text-white shadow-md transition hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:w-80 app:h-14 app:flex-1! app:w-auto! app:rounded-2xl app:text-base app:font-bold app:shadow-none"
                >
                  {loading ? "Creating Profile..." : "Create Matrimonial Profile"}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* TOAST ANIMATION */}
      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(30px);
          }

          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </section>
  );
}