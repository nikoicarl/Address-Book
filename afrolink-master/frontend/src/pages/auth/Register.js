import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import { Country, State, City } from "country-state-city";
import "./css/auth.css";
import authBg from "../../assets/images/auth-bg2.jpg";

const ROLES = [
  { value: "customer", label: "Customer", desc: "Browse & buy",   icon: "fa-solid fa-user" },
  { value: "vendor",   label: "Vendor",   desc: "Sell products",  icon: "fa-solid fa-store" },
  { value: "driver",   label: "Driver",   desc: "Deliver & earn", icon: "fa-solid fa-motorcycle" },
];

// Currencies supported by the platform (mirrors VendorProductForm)
const CURRENCIES = [
  { code: "CAD", label: "CAD — Canadian Dollar",     symbol: "C$" },
  { code: "USD", label: "USD — US Dollar",            symbol: "$"  },
  { code: "GBP", label: "GBP — British Pound",        symbol: "£"  },
  { code: "EUR", label: "EUR — Euro",                 symbol: "€"  },
  { code: "NGN", label: "NGN — Nigerian Naira",       symbol: "₦"  },
  { code: "GHS", label: "GHS — Ghanaian Cedi",        symbol: "₵"  },
  { code: "KES", label: "KES — Kenyan Shilling",      symbol: "KSh"},
  { code: "ZAR", label: "ZAR — South African Rand",   symbol: "R"  },
];

// Derive a sensible default currency from the selected country
const COUNTRY_CURRENCY_MAP = {
  CA: "CAD", US: "USD", GB: "GBP",
  NG: "NGN", GH: "GHS", KE: "KES", ZA: "ZAR",
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR",
  NL: "EUR", BE: "EUR", AT: "EUR", PT: "EUR",
};

// Each entry maps a country ISO code to the label used for its subdivisions.
const PROVINCE_LABEL = {
  US: "State",
  AU: "State",
  GB: "Country / Region",
  NG: "State / Region",
  GH: "Region",
  ZA: "Province",
};

export default function Register() {
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get("role") || "customer";

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    country:  "",
    province: "",
    city:     "",
    role:     defaultRole,
    currency: "CAD",   // ← new: stored in profiles.currency
  });

  const [countries, setCountries] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities,    setCities]    = useState([]);

  const [loading, setLoading] = useState(false);
  const [showPw,  setShowPw]  = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  // ── Country list ──────────────────────────────────────────────────────────
  useEffect(() => {
    const all = Country.getAllCountries().map((c) => ({
      code: c.isoCode,
      name: c.name,
    }));
    setCountries(all);

    const ca = all.find((c) => c.code === "CA") ?? all[0];
    if (ca) setForm((f) => ({ ...f, country: ca.code }));
  }, []);

  // ── Province / State list ─────────────────────────────────────────────────
  useEffect(() => {
    if (!form.country) return;

    const list = State.getStatesOfCountry(form.country).map((s) => ({
      code: s.isoCode,
      name: s.name,
    }));

    setProvinces(list);
    setCities([]);

    // Auto-suggest currency based on country, but don't override a manual pick
    const suggestedCurrency = COUNTRY_CURRENCY_MAP[form.country];

    setForm((f) => ({
      ...f,
      province: list[0]?.code ?? "",
      city: "",
      ...(suggestedCurrency ? { currency: suggestedCurrency } : {}),
    }));
  }, [form.country]);

  // ── City list ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!form.country || !form.province) return;

    const list = City.getCitiesOfState(form.country, form.province).map(
      (c) => c.name,
    );

    setCities(list);
    setForm((f) => ({ ...f, city: list[0] ?? "" }));
  }, [form.country, form.province]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const handleChange = (e) => set(e.target.name, e.target.value);

  const provinceLabel = PROVINCE_LABEL[form.country] ?? "Province / Territory";

  // Selected currency meta for the live preview badge
  const selectedCurrency = CURRENCIES.find((c) => c.code === form.currency) ?? CURRENCIES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      const countryName  = countries.find((c) => c.code === form.country)?.name ?? form.country;
      const provinceName = provinces.find((p) => p.code === form.province)?.name ?? form.province;
      const location = [form.city, provinceName, countryName].filter(Boolean).join(", ");

      // currency is included in form spread and sent to the backend
      const user = await register({ ...form, city: location });

      const redirects = {
        vendor:   "/vendor",
        driver:   "/driver",
        customer: "/account",
      };
      navigate(redirects[user.role] ?? "/", { replace: true });
    } catch (err) {
      toast.error(
        err.response?.data?.error ?? "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al-auth-wrap">

      {/* ── Left panel ───────────────────────────────────────────────────── */}
      <div className="al-auth-left">
        <div
          className="al-auth-left-img"
          style={{ backgroundImage: `url(${authBg})` }}
        />
        <div className="al-auth-pattern" />
        <div className="al-auth-left-content">
          <div className="al-auth-logo-badge">
            <i className="fa-solid fa-earth-africa" />
            AfroLink
          </div>
          <div className="al-auth-left-bottom">
            <h2>
              Join the AfroLink
              <br />
              Community
            </h2>
            <p>Connect, shop &amp; grow together.</p>
          </div>
        </div>
      </div>

      {/* ── Right panel ──────────────────────────────────────────────────── */}
      <div
        className="al-auth-right"
        style={{ padding: "32px 64px", alignItems: "flex-start", overflowY: "auto" }}
      >
        <div className="al-auth-form-box" style={{ paddingTop: 16 }}>

          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
            <h1 style={{ margin: 0 }}>Join AfroLink</h1>
            <Link
              to="/"
              style={{
                width: 36, height: 36, borderRadius: 8,
                background: "var(--brand-light)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "var(--text-muted)", textDecoration: "none", fontSize: "0.85rem",
              }}
            >
              <i className="fa-solid fa-xmark" />
            </Link>
          </div>

          {/* Role selector */}
          <div className="al-role-grid">
            {ROLES.map((r) => (
              <div
                key={r.value}
                className={`al-role-card ${form.role === r.value ? "active" : ""}`}
                onClick={() => set("role", r.value)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && set("role", r.value)}
              >
                <i className={`${r.icon} role-icon`} />
                <span className="role-label">{r.label}</span>
                <span className="role-desc">{r.desc}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit}>

            {/* Name */}
            <div className="al-form-group">
              <div className="al-name-row">
                <div>
                  <label className="al-form-label">First Name</label>
                  <input
                    type="text" name="firstName" className="al-form-input"
                    placeholder="First name" required autoComplete="given-name"
                    value={form.firstName} onChange={handleChange}
                  />
                </div>
                <div>
                  <label className="al-form-label">Last Name</label>
                  <input
                    type="text" name="lastName" className="al-form-input"
                    placeholder="Last name" required autoComplete="family-name"
                    value={form.lastName} onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Email */}
            <div className="al-form-group">
              <label className="al-form-label">Email Address</label>
              <input
                type="email" name="email" className="al-form-input"
                placeholder="you@example.com" required autoComplete="email"
                value={form.email} onChange={handleChange}
              />
            </div>

            {/* Password */}
            <div className="al-form-group">
              <label className="al-form-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  name="password" className="al-form-input"
                  placeholder="Your password" required autoComplete="new-password"
                  value={form.password} onChange={handleChange}
                  style={{ paddingRight: "44px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  style={{
                    position: "absolute", right: 14, top: "50%",
                    transform: "translateY(-50%)",
                    background: "none", border: "none",
                    cursor: "pointer", color: "var(--text-muted)",
                    fontSize: "0.9rem", padding: 0,
                  }}
                >
                  <i className={`fa-regular ${showPw ? "fa-eye-slash" : "fa-eye"}`} />
                </button>
              </div>
            </div>

            {/* Country */}
            <div className="al-form-group">
              <label className="al-form-label">Country</label>
              <select
                name="country" className="al-select"
                value={form.country} onChange={handleChange}
                disabled={countries.length === 0}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Province / State */}
            <div className="al-form-group">
              <label className="al-form-label">{provinceLabel}</label>
              <select
                name="province" className="al-select"
                value={form.province} onChange={handleChange}
                disabled={provinces.length === 0}
              >
                {provinces.length === 0
                  ? <option value="">No regions available</option>
                  : provinces.map((p) => (
                      <option key={p.code} value={p.code}>{p.name}</option>
                    ))
                }
              </select>
            </div>

            {/* City */}
            <div className="al-form-group">
              <label className="al-form-label">City</label>
              <select
                name="city" className="al-select"
                value={form.city} onChange={handleChange}
                disabled={cities.length === 0}
              >
                {cities.length === 0
                  ? <option value="">No cities available</option>
                  : cities.map((c) => <option key={c} value={c}>{c}</option>)
                }
              </select>
            </div>

            {/* ── Currency ──────────────────────────────────────────────────
                Shown for all roles; the hint copy adapts for vendors.
                Stored in profiles.currency (CHAR 3, e.g. "CAD").
            ─────────────────────────────────────────────────────────────── */}
            <div className="al-form-group">
              <label className="al-form-label">
                Preferred Currency
                {form.role === "vendor" && (
                  <span style={{
                    marginLeft: 8,
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--brand)",
                    background: "var(--brand-light)",
                    padding: "2px 7px",
                    borderRadius: 99,
                  }}>
                    Vendor pricing
                  </span>
                )}
              </label>

              {/* Currency select + live symbol badge */}
              <div style={{ position: "relative" }}>
                {/* Symbol badge on the left */}
                <span style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  color: "var(--brand)",
                  pointerEvents: "none",
                  userSelect: "none",
                  minWidth: 20,
                  textAlign: "center",
                  zIndex: 1,
                }}>
                  {selectedCurrency.symbol}
                </span>

                <select
                  name="currency"
                  className="al-select"
                  value={form.currency}
                  onChange={handleChange}
                  style={{ paddingLeft: 36 }}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
              </div>

              {/* Contextual hint */}
              <p style={{
                margin: "6px 0 0",
                fontSize: "0.72rem",
                color: "var(--text-muted)",
                lineHeight: 1.5,
              }}>
                {form.role === "vendor"
                  ? "This becomes the default currency for your product listings and payouts. You can change it later in your store settings."
                  : "Used to display prices and totals across the platform."}
              </p>

              {/* Vendor-only info banner */}
              {form.role === "vendor" && (
                <div style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  marginTop: 10,
                  padding: "10px 13px",
                  borderRadius: 10,
                  background: "var(--brand-light)",
                  border: "1px solid color-mix(in srgb, var(--brand) 20%, transparent)",
                }}>
                  <i
                    className="fa-solid fa-circle-info"
                    style={{ color: "var(--brand)", fontSize: "0.8rem", marginTop: 2, flexShrink: 0 }}
                  />
                  <span style={{ fontSize: "0.73rem", color: "var(--text-muted)", lineHeight: 1.55 }}>
                    Customers will see prices in their own currency. Your payouts are
                    settled in <strong style={{ color: "var(--text)" }}>{form.currency}</strong> unless
                    adjusted in your finance settings.
                  </span>
                </div>
              )}
            </div>

            <button type="submit" className="al-btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />
                  Creating account…
                </>
              ) : (
                "Create My Account"
              )}
            </button>

            <p className="al-terms">
              By joining you agree to our <Link to="/terms">Terms</Link> and{" "}
              <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </form>

          <div className="al-divider" style={{ margin: "0 0 16px" }}>
            or sign up with
          </div>

          <div className="al-social-row">
            <button type="button" className="al-social-btn al-social-google">
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" />
                <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" />
                <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" />
                <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" />
              </svg>
              Google
            </button>
            <button type="button" className="al-social-btn al-social-facebook">
              <i className="fa-brands fa-facebook" style={{ fontSize: "1.1rem" }} />
              facebook
            </button>
          </div>

          <p className="al-auth-footer" style={{ marginTop: 16 }}>
            Already have an account?{" "}
            <Link to="/login">
              Sign in{" "}
              <i className="fa-solid fa-arrow-right" style={{ fontSize: "0.75rem" }} />
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}