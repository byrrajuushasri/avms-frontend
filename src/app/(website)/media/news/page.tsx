"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

import {
  FaSearch,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaArrowRight,
  FaFire,
  FaUsers,
  FaTimes,
  FaSyncAlt,
  FaImage,
  FaChevronDown,
} from "react-icons/fa";

/* =========================================================
   TYPES
========================================================= */

type NewsCategory =
  | "State News"
  | "District News"
  | "Mandal News"
  | "Sangam News";

type NewsItem = {
  id: number;
  title: string;
  description: string;
  category: NewsCategory | string;
  location?: string | null;
  district?: string | null;
  mandal?: string | null;
  sangham?: string | null;
  date: string;
  mediaType?: string | null;
  mediaUrl?: string | null;
  featured?: boolean;
  status?: "Active" | "Inactive" | string;
  createdAt?: string;
  updatedAt?: string;
};

/* =========================================================
   API
========================================================= */

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

/*
  IMPORTANT:
  Your previous code was calling:
  
      http://localhost:5000

  which caused 404.

  News API should be:
  
      http://localhost:5000/news
*/

const NEWS_API = `${BACKEND_URL}/news`;
const LOCATIONS_API = `${BACKEND_URL}/locations`;

/* =========================================================
   HELPERS
========================================================= */

const getMediaUrl = (url?: string | null) => {
  if (!url) return "";

  const cleanUrl = String(url).trim();

  if (!cleanUrl) return "";

  /*
    Already a complete URL
  */
  if (
    cleanUrl.startsWith("http://") ||
    cleanUrl.startsWith("https://") ||
    cleanUrl.startsWith("blob:")
  ) {
    return cleanUrl;
  }

  /*
    Backend relative path

    /uploads/news/image.jpg
    ->
    http://localhost:5000/uploads/news/image.jpg
  */
  if (cleanUrl.startsWith("/")) {
    return `${BACKEND_URL}${cleanUrl}`;
  }

  /*
    uploads/news/image.jpg
    ->
    http://localhost:5000/uploads/news/image.jpg
  */
  return `${BACKEND_URL}/${cleanUrl}`;
};

/* =========================================================
   FORMAT DATE
========================================================= */

const formatDate = (date?: string) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/* =========================================================
   NORMALIZE MEDIA TYPE
========================================================= */

const isImageNews = (item: NewsItem) => {
  /*
    If mediaType is not available, allow the record.
    This prevents old database records from disappearing.
  */

  if (!item.mediaType) {
    return true;
  }

  return String(item.mediaType)
    .trim()
    .toLowerCase() === "image";
};

/* =========================================================
   PAGE
========================================================= */

export default function StateNewsPage() {
  const [newsData, setNewsData] = useState<NewsItem[]>([]);

  const [district, setDistrict] = useState("");
  const [mandal, setMandal] = useState("");
  const [sangham, setSangham] = useState("");
  const [districtOptions, setDistrictOptions] =
    useState<Array<{ id?: number | string; name?: string; district_name?: string }>>([]);
  const [mandalOptions, setMandalOptions] =
    useState<Array<{ id?: number | string; name?: string; mandal_name?: string }>>([]);

  const [visibleCount, setVisibleCount] = useState(8);

  const [selectedNews, setSelectedNews] =
    useState<NewsItem | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /* =======================================================
     FETCH NEWS
  ======================================================= */

  const fetchNews = async () => {
    try {
      setLoading(true);
      setError("");

      console.log("Fetching News API:", NEWS_API);

      const response = await fetch(NEWS_API, {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      console.log(
        "News API Status:",
        response.status,
        response.statusText
      );

      if (!response.ok) {
        let errorMessage = "";

        try {
          errorMessage = await response.text();
        } catch {
          errorMessage = "";
        }

        console.error(
          "News API Error Response:",
          errorMessage
        );

        throw new Error(
          `Failed to fetch news. Status: ${response.status}`
        );
      }

      const data = await response.json();

      console.log("News API Response:", data);

      /*
        Supported API responses:

        1. [
             {...},
             {...}
           ]

        2. {
             data: [
               {...},
               {...}
             ]
           }

        3. {
             items: [
               {...}
             ]
           }
      */

      let newsArray: NewsItem[] = [];

      if (Array.isArray(data)) {
        newsArray = data;
      } else if (Array.isArray(data?.data)) {
        newsArray = data.data;
      } else if (Array.isArray(data?.items)) {
        newsArray = data.items;
      } else if (Array.isArray(data?.news)) {
        newsArray = data.news;
      }

      /*
        Only image news.
      */

      const imageNews = newsArray.filter(
        (item) => isImageNews(item)
      );

      /*
        Active news only.
        If status doesn't exist, allow the record.
      */

      const activeNews = imageNews.filter(
        (item) =>
          !item.status ||
          String(item.status).toLowerCase() === "active"
      );

      /*
        Sort latest first.
      */

      activeNews.sort((a, b) => {
        const dateA = new Date(
          a.date || a.createdAt || ""
        ).getTime();

        const dateB = new Date(
          b.date || b.createdAt || ""
        ).getTime();

        return dateB - dateA;
      });

      setNewsData(activeNews);
    } catch (err) {
      console.error("News API Error:", err);

      setError(
        "News data load కాలేదు. Backend server మరియు News API endpoint check చేయండి."
      );

      setNewsData([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDistricts = async () => {
    try {
      const response = await fetch(`${LOCATIONS_API}/districts`);
      if (!response.ok) throw new Error("Failed to fetch districts");
      const data = await response.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : [];
      setDistrictOptions(list);
    } catch (err) {
      console.error("District fetch error:", err);
      setDistrictOptions([]);
    }
  };

  const fetchMandals = async (districtName: string) => {
    if (!districtName) {
      setMandalOptions([]);
      return;
    }

    const selectedDistrict = districtOptions.find(
      (item) =>
        (item.name || item.district_name || "") === districtName
    );

    if (!selectedDistrict?.id) {
      setMandalOptions([]);
      return;
    }

    try {
      const response = await fetch(
        `${LOCATIONS_API}/districts/${selectedDistrict.id}/mandals`
      );
      if (!response.ok) throw new Error("Failed to fetch mandals");
      const data = await response.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.mandals)
            ? data.mandals
            : [];
      setMandalOptions(list);
    } catch (err) {
      console.error("Mandal fetch error:", err);
      setMandalOptions([]);
    }
  };

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    fetchNews();
    fetchDistricts();
  }, []);

  /* =======================================================
     FILTER NEWS
  ======================================================= */

  const filteredNews = useMemo(() => {
    return newsData.filter((news) => {
      const locationParts = (news.location || "")
        .split(",")
        .map((part) => part.trim());
      const newsDistrict =
        news.district || locationParts[0] || "";
      const newsMandal =
        news.mandal || locationParts[1] || "";
      const newsSangham =
        news.sangham || locationParts[2] || "";

      const districtMatch =
        !district ||
        newsDistrict.toLowerCase() === district.toLowerCase();

      const mandalMatch =
        !mandal ||
        newsMandal.toLowerCase() === mandal.toLowerCase();

      const sanghamMatch =
        !sangham ||
        newsSangham.toLowerCase().includes(sangham.toLowerCase());

      return (
        districtMatch &&
        mandalMatch &&
        sanghamMatch
      );
    });
  }, [
    newsData,
    district,
    mandal,
    sangham,
  ]);

  /* =======================================================
     DISPLAY NEWS
  ======================================================= */

  const displayedNews = filteredNews.slice(
    0,
    visibleCount
  );

  /* =======================================================
     FEATURED NEWS
  ======================================================= */

  const featuredNews = district
    ? filteredNews.find(
        (news) =>
          news.featured === true &&
          (!news.status ||
            String(news.status).toLowerCase() === "active")
      )
    : undefined;

  /* =======================================================
     CLEAR FILTERS
  ======================================================= */

  const clearFilters = () => {
    setDistrict("");
    setMandal("");
    setSangham("");
    setMandalOptions([]);
    setVisibleCount(8);
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      <main className="min-h-screen bg-gray-50">

        {/* =================================================
            HEADER
        ================================================= */}

        <section className="bg-white border-b border-gray-200">

          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

            <div>

              {/* TITLE */}

              <div>

                <div className="flex items-center gap-2 mb-1">

                  <span className="w-2 h-2 rounded-full bg-rose-600" />

                  <span className="text-xs font-semibold uppercase tracking-wide text-rose-600">
                    Media & News
                  </span>

                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Arya Vysya Mahasabha
                </h1>

                <p className="text-sm text-gray-500 mt-1">
                  Latest community news, events and updates
                </p>

              </div>

            </div>

          </div>

        </section>

        {/* =================================================
            LOCATION FILTERS
        ================================================= */}

        <section className="bg-white border-b border-gray-200">

          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-3">

            <div className="grid gap-3 md:grid-cols-3">
              <div className="relative">
                <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                <select
                  value={district}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDistrict(value);
                    setMandal("");
                    setSangham("");
                    setVisibleCount(8);
                    fetchMandals(value);
                  }}
                  className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                >
                  <option value="">All Districts</option>
                  {districtOptions.map((item) => {
                    const name = item.name || item.district_name || "";
                    return (
                      <option key={String(item.id ?? name)} value={name}>
                        {name}
                      </option>
                    );
                  })}
                </select>
                <FaChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              </div>

              <div className="relative">
                <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                <select
                  value={mandal}
                  onChange={(e) => {
                    setMandal(e.target.value);
                    setSangham("");
                    setVisibleCount(8);
                  }}
                  disabled={!district}
                  className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                >
                  <option value="">
                    {district ? "All Mandals" : "Select District First"}
                  </option>
                  {mandalOptions.map((item) => {
                    const name = item.name || item.mandal_name || "";
                    return (
                      <option key={String(item.id ?? name)} value={name}>
                        {name}
                      </option>
                    );
                  })}
                </select>
                <FaChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              </div>

              <div className="relative">
                <FaUsers className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                <input
                  type="text"
                  value={sangham}
                  onChange={(e) => {
                    setSangham(e.target.value);
                    setVisibleCount(8);
                  }}
                  disabled={!mandal}
                  placeholder={mandal ? "Search Sangham" : "Select Mandal First"}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-700 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                />
              </div>
            </div>

          </div>

        </section>

        {/* =================================================
            MAIN CONTENT
        ================================================= */}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

          {/* =================================================
              API INFO / ERROR
          ================================================= */}

          {error && (

            <div className="mb-7 bg-red-50 border border-red-200 rounded-xl p-4">

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                <div>

                  <p className="text-sm text-red-700">
                    {error}
                  </p>

                  <p className="text-xs text-red-500 mt-1 break-all">
                    API: {NEWS_API}
                  </p>

                </div>

                <button
                  type="button"
                  onClick={fetchNews}
                  className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  <FaSyncAlt />
                  Retry
                </button>

              </div>

            </div>

          )}

          {/* =================================================
              LOADING
          ================================================= */}

          {loading && (

            <div className="bg-white border border-gray-200 rounded-2xl py-20 text-center">

              <div className="w-10 h-10 border-4 border-rose-100 border-t-rose-600 rounded-full animate-spin mx-auto" />

              <p className="text-sm text-gray-500 mt-4">
                Loading news...
              </p>

            </div>

          )}

          {/* =================================================
              FEATURED NEWS
          ================================================= */}

          {!loading && featuredNews && (

              <section className="mb-9">

                <div className="flex items-center justify-between mb-4">

                  <div>

                    <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                      Featured News
                    </h2>

                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      Important Mahasabha update
                    </p>

                  </div>

                  <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                    <FaFire />
                    Latest
                  </span>

                </div>

                <div className="grid md:grid-cols-2 bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm">

                  {/* MEDIA */}

                  <div className="relative h-60 md:h-72 bg-gray-100">

                    {featuredNews.mediaUrl ? (

                      <Image
                        src={getMediaUrl(
                          featuredNews.mediaUrl
                        )}
                        alt={featuredNews.title}
                        fill
                        unoptimized
                        priority
                        className="object-cover"
                      />

                    ) : (

                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">

                        <FaImage className="text-5xl mb-3" />

                        <span className="text-sm">
                          No Image Available
                        </span>

                      </div>

                    )}

                    <div className="absolute top-4 left-4">

                      <span className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                        FEATURED
                      </span>

                    </div>

                  </div>

                  {/* CONTENT */}

                  <div className="p-5 sm:p-7 flex flex-col justify-center">

                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-3">

                      <span className="bg-rose-50 text-rose-600 px-2.5 py-1 rounded-md font-semibold">
                        {featuredNews.category}
                      </span>

                      {featuredNews.location && (

                        <span className="flex items-center gap-1">
                          <FaMapMarkerAlt />
                          {featuredNews.location}
                        </span>

                      )}

                      <span className="flex items-center gap-1">
                        <FaCalendarAlt />
                        {formatDate(featuredNews.date)}
                      </span>

                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
                      {featuredNews.title}
                    </h2>

                    <p className="text-sm text-gray-500 mt-3 leading-relaxed line-clamp-4">
                      {featuredNews.description}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedNews(featuredNews)
                      }
                      className="inline-flex items-center gap-2 text-rose-600 font-semibold text-sm mt-5 hover:gap-3 transition-all w-fit"
                    >
                      Read More
                      <FaArrowRight className="text-xs" />
                    </button>

                  </div>

                </div>

              </section>

            )}

          {/* =================================================
              NEWS LIST
          ================================================= */}

          {!loading && district === "" && (
            <div className="rounded-2xl border border-gray-200 bg-white px-5 py-12 text-center">
              <FaMapMarkerAlt className="mx-auto text-2xl text-rose-600" />
              <p className="mt-3 text-sm font-semibold text-gray-700">
                Select a district to view news.
              </p>
            </div>
          )}

          {!loading && district !== "" && (

            <section>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">

                <div>

                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                    Latest News
                  </h2>

                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Arya Vysya Mahasabha updates
                  </p>

                </div>

                <div className="text-xs font-semibold text-gray-500 bg-white border border-gray-200 px-3 py-2 rounded-lg">
                  {filteredNews.length} News
                </div>

              </div>

              {/* =================================================
                  NEWS GRID
              ================================================= */}

              {displayedNews.length > 0 ? (

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

                  {displayedNews.map((news) => (

                    <article
                      key={news.id}
                      className="group bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300"
                    >

                      {/* IMAGE */}

                      <div className="relative h-44 overflow-hidden bg-gray-100">

                        {news.mediaUrl ? (

                          <Image
                            src={getMediaUrl(
                              news.mediaUrl
                            )}
                            alt={news.title}
                            fill
                            unoptimized
                            className="object-cover group-hover:scale-105 transition duration-500"
                          />

                        ) : (

                          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">

                            <FaImage className="text-4xl mb-2" />

                            <span className="text-xs">
                              No Image
                            </span>

                          </div>

                        )}

                        {/* CATEGORY */}

                        <div className="absolute top-3 left-3">

                          <span className="bg-white/95 text-rose-600 px-2.5 py-1 rounded-md text-[11px] font-bold shadow-sm">
                            {news.category}
                          </span>

                        </div>

                      </div>

                      {/* CONTENT */}

                      <div className="p-4">

                        <div className="flex items-center gap-3 text-[11px] text-gray-400 mb-2.5">

                          <span className="flex items-center gap-1">
                            <FaCalendarAlt />
                            {formatDate(news.date)}
                          </span>

                          {news.location && (

                            <span className="flex items-center gap-1 truncate">

                              <FaMapMarkerAlt />

                              {news.location}

                            </span>

                          )}

                        </div>

                        <h3 className="text-base font-bold text-gray-900 leading-snug line-clamp-2 group-hover:text-rose-600 transition">
                          {news.title}
                        </h3>

                        <p className="text-xs text-gray-500 leading-relaxed mt-2.5 line-clamp-3">
                          {news.description}
                        </p>

                        {/* READ MORE */}

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedNews(news)
                          }
                          className="inline-flex items-center gap-2 text-rose-600 font-semibold text-xs mt-4 hover:gap-3 transition-all"
                        >
                          Read More
                          <FaArrowRight className="text-[10px]" />
                        </button>

                      </div>

                    </article>

                  ))}

                </div>

              ) : (

                /* =================================================
                   NO RESULTS
                ================================================= */

                <div className="bg-white rounded-2xl border border-gray-200 text-center py-16 px-5">

                  <div className="w-14 h-14 mx-auto bg-rose-50 text-rose-600 rounded-full flex items-center justify-center">

                    <FaSearch />

                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mt-4">
                    {newsData.length === 0
                      ? "No News Available"
                      : "No News Found"}
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    {newsData.length === 0
                      ? "News will appear here when published."
                      : "Try different location filters."}
                  </p>

                  {newsData.length > 0 && (

                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-5 bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold"
                    >
                      Clear Filters
                    </button>

                  )}

                </div>

              )}

              {/* =================================================
                  LOAD MORE
              ================================================= */}

              {visibleCount < filteredNews.length && (

                <div className="text-center mt-8">

                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount(
                        (prev) => prev + 4
                      )
                    }
                    className="inline-flex items-center gap-2 bg-white border border-rose-600 text-rose-600 hover:bg-rose-600 hover:text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition"
                  >
                    Load More
                    <FaArrowRight className="text-xs" />
                  </button>

                </div>

              )}

            </section>

          )}

        </div>

      </main>

      {/* =====================================================
          NEWS DETAILS MODAL
      ====================================================== */}

      {selectedNews && (

        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() =>
            setSelectedNews(null)
          }
        >

          <div
            className="bg-white w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-5 py-4 flex items-center justify-between">

              <div>

                <p className="text-[11px] font-bold uppercase tracking-wide text-rose-600">
                  {selectedNews.category}
                </p>

                <h2 className="text-lg font-bold text-gray-900 mt-0.5">
                  News Details
                </h2>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedNews(null)
                }
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-rose-50 text-gray-500 hover:text-rose-600 flex items-center justify-center transition"
              >
                <FaTimes />
              </button>

            </div>

            {/* MODAL IMAGE */}

            <div className="relative w-full bg-black">

              {selectedNews.mediaUrl ? (

                <div className="relative w-full h-64 sm:h-96">

                  <Image
                    src={getMediaUrl(
                      selectedNews.mediaUrl
                    )}
                    alt={selectedNews.title}
                    fill
                    unoptimized
                    className="object-contain"
                  />

                </div>

              ) : (

                <div className="h-64 sm:h-96 flex flex-col items-center justify-center text-gray-400">

                  <FaImage className="text-5xl mb-3" />

                  <span className="text-sm">
                    No Image Available
                  </span>

                </div>

              )}

            </div>

            {/* MODAL CONTENT */}

            <div className="p-5 sm:p-7">

              {/* META */}

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-4">

                <span className="flex items-center gap-1.5">

                  <FaCalendarAlt className="text-rose-500" />

                  {formatDate(
                    selectedNews.date
                  )}

                </span>

                {selectedNews.location && (

                  <span className="flex items-center gap-1.5">

                    <FaMapMarkerAlt className="text-rose-500" />

                    {selectedNews.location}

                  </span>

                )}

              </div>

              {/* TITLE */}

              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
                {selectedNews.title}
              </h1>

              {/* DESCRIPTION */}

              <div className="mt-5">

                <h3 className="text-sm font-bold text-gray-900 mb-2">
                  News Description
                </h3>

                <p className="text-sm sm:text-base text-gray-600 leading-7 whitespace-pre-line">
                  {selectedNews.description}
                </p>

              </div>

              {/* CLOSE */}

              <div className="mt-7 pt-5 border-t border-gray-100">

                <button
                  type="button"
                  onClick={() =>
                    setSelectedNews(null)
                  }
                  className="bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition"
                >
                  Close
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </>
  );
}
