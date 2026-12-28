import Link from "next/link";

import { FaPhoneAlt, FaEnvelope, FaMapMarkerAlt } from "react-icons/fa";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/membership", label: "Membership" },
  { href: "/contact", label: "Contact Us" },
  { href: "/privacy-policy", label: "Privacy Policy" },
];

/** Website footer: light background, maroon headings. */
export default function Footer() {
  return (
    <footer className="border-t border-[#eadbdc] bg-[#fffaf5] text-gray-700">
      {/* Top */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:grid-cols-2 lg:grid-cols-3">
        {/* Company */}
        <div>
          <h2 className="mb-4 text-2xl font-bold text-[#800018]">Aaryavysya Matrimony</h2>
          <p className="leading-7 text-gray-600">
            Trusted Aaryavysya Matrimony platform helping families find
            genuine and verified bride & groom profiles across India.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="mb-5 text-xl font-semibold text-[#800018]">Quick Links</h3>
          <ul className="space-y-3 text-gray-600">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-[#800018]">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h3 className="mb-5 text-xl font-semibold text-[#800018]">Contact Us</h3>
          <div className="space-y-4 text-gray-600">
            <div className="flex items-center gap-3">
              <FaPhoneAlt className="text-[#800018]" />
              <span>+91 92461 19408</span>
            </div>
            <div className="flex items-center gap-3">
              <FaEnvelope className="text-[#800018]" />
              <span>beldaguru@gmail.com</span>
            </div>
            <div className="flex items-start gap-3">
              <FaMapMarkerAlt className="mt-1 text-[#800018]" />
              <span>Hyderabad, Telangana, India</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t border-[#eadbdc]">
        <div className="mx-auto flex max-w-7xl items-center justify-center px-6 py-5 text-center">
          <p className="text-sm text-gray-500">© 2026 Aaryavysya Matrimony. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}
