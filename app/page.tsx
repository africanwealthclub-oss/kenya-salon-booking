"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  Camera,
  CheckCircle2,
  ChevronsLeftRight,
  Clock,
  Gem,
  Heart,
  MessageCircle,
  Phone,
  Star,
  Tag,
  Users,
  X,
} from "lucide-react";
import {
  AFTER_PHOTO,
  AFTER_PHOTO_ALT,
  BEFORE_PHOTO,
  BEFORE_PHOTO_ALT,
  DEPOSIT_KES,
  GALLERY_PHOTOS,
  HERO_PHOTO,
  HERO_PHOTO_ALT,
  SALON_PHONE_DISPLAY,
  SALON_WHATSAPP,
  SERVICES,
  SERVICE_GROUPS,
  STAFF,
  TESTIMONIALS,
  TIME_SLOTS,
  formatDuration,
  formatPrice,
  serviceById,
  staffById,
  staffForService,
  type Service,
  type Staff,
} from "../lib/data";
import {
  MONTH_NAMES,
  createBooking,
  isPastDay,
  isSlotFree,
  isToday,
  loadBookings,
  monthDays,
  prettyDate,
  takenSlots,
  todayKey,
  type Booking,
} from "../lib/bookings";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type BookTarget = { service?: string; staff?: string };

function parseBookHash(): BookTarget | null {
  if (typeof window === "undefined") return null;
  const h = window.location.hash;
  if (!h.startsWith("#book")) return null;
  const q = h.includes("?") ? h.split("?")[1] : "";
  const params = new URLSearchParams(q);
  return {
    service: params.get("service") ?? undefined,
    staff: params.get("staff") ?? undefined,
  };
}

function LogoMark() {
  return (
    <span className="logo" aria-label="Zuri Hair & Beauty">
      <span className="logo-badge">Z&amp;B</span>
      <span className="logo-word">
        Zuri Hair &amp; Beauty
      </span>
    </span>
  );
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);

  // --- Booking popup state ---
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [preferredStaffId, setPreferredStaffId] = useState<string | null>(null);
  const [calMonth, setCalMonth] = useState(() => {
    const n = new Date();
    return { year: n.getFullYear(), month: n.getMonth() };
  });
  const [dateKey, setDateKey] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [depositPaid, setDepositPaid] = useState(false);
  const [payChoice, setPayChoice] = useState<"now" | "store">("now");

  // --- Page state ---
  const [baPos, setBaPos] = useState(50);
  const [following, setFollowing] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocusedRef = useRef<Element | null>(null);

  useEffect(() => {
    setBookings(loadBookings());
    setMounted(true);
    const target = parseBookHash();
    if (target) openFromTarget(target);
    const onHash = () => {
      const t = parseBookHash();
      if (t) openFromTarget(t);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus management + scroll lock while the popup is open.
  useEffect(() => {
    if (!modalOpen) return;
    lastFocusedRef.current = document.activeElement;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => dialogRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = "";
      const el = lastFocusedRef.current as HTMLElement | null;
      el?.focus?.();
    };
  }, [modalOpen]);

  const service: Service | undefined = serviceId ? serviceById(serviceId) : undefined;
  const staff: Staff | undefined = staffId ? staffById(staffId) : undefined;
  const staffOptions = useMemo(() => (service ? staffForService(service) : []), [service]);

  const taken = useMemo(() => {
    if (!staffId || !dateKey) return new Set<string>();
    return takenSlots(bookings, staffId, dateKey);
  }, [bookings, staffId, dateKey]);

  const days = useMemo(() => monthDays(calMonth.year, calMonth.month), [calMonth]);
  const firstDow = new Date(calMonth.year, calMonth.month, 1).getDay();

  const resetFlow = (target?: BookTarget) => {
    setStep(1);
    setServiceId(target?.service && serviceById(target.service) ? target.service : null);
    setStaffId(null);
    setPreferredStaffId(target?.staff && staffById(target.staff) ? target.staff : null);
    setDateKey(null);
    setTime(null);
    setName("");
    setPhone("");
    setConfirmed(null);
    setDepositPaid(false);
    setPayChoice("now");
    if (target?.service && serviceById(target.service)) setStep(2);
  };

  const openFromTarget = (target: BookTarget) => {
    resetFlow(target);
    setModalOpen(true);
  };

  const openModal = (target?: BookTarget) => {
    resetFlow(target);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    if (typeof window !== "undefined" && window.location.hash.startsWith("#book")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  const onDialogKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeModal();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const els = dialogRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (els.length === 0) return;
    const first = els[0];
    const last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const pickService = (id: string) => {
    const svc = serviceById(id);
    setServiceId(id);
    setStaffId(null);
    setDateKey(null);
    setTime(null);
    // If the customer asked for a specific stylist and they offer this
    // service, take them straight to date & time with that stylist.
    if (preferredStaffId && svc && staffForService(svc).some((s) => s.id === preferredStaffId)) {
      setStaffId(preferredStaffId);
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const pickStaff = (id: string) => {
    setStaffId(id);
    setDateKey(null);
    setTime(null);
    setStep(3);
  };

  const pickDate = (d: Date) => {
    if (isPastDay(d) || d.getDay() === 0) return; // closed Sundays
    setDateKey(toDateKey(d));
    setTime(null);
  };

  const confirmBooking = () => {
    if (!service || !staff || !dateKey || !time || !name.trim() || !phone.trim()) return;
    if (!isSlotFree(bookings, staff.id, dateKey, time, service.durationMin)) return;
    const b = createBooking({
      serviceId: service.id,
      staffId: staff.id,
      date: dateKey,
      time,
      durationMin: service.durationMin,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      depositPaid: payChoice === "now" ? depositPaid : false,
    });
    setBookings(loadBookings());
    setConfirmed(b);
    setStep(5);
  };

  const startOver = () => {
    resetFlow();
  };

  const shiftMonth = (delta: number) => {
    setCalMonth((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const advanceFromSummary = () => {
    if (step === 1) return;
    if (step === 2) return;
    if (step === 3) {
      if (dateKey && time) setStep(4);
      return;
    }
    if (step === 4) confirmBooking();
  };

  const summaryReady = step === 4 ? Boolean(name.trim() && phone.trim()) : step === 3 ? Boolean(dateKey && time) : false;

  const waMessage = confirmed
    ? `Hello ${confirmed.customerName}! Your appointment at Zuri Hair & Beauty is confirmed.\n\n${serviceById(confirmed.serviceId)?.name} with ${staffById(confirmed.staffId)?.name}\n${prettyDate(confirmed.date)} at ${confirmed.time}\nDeposit: ${formatPrice(DEPOSIT_KES)} (${confirmed.depositPaid ? "paid" : "to be paid"})\n\nWe can't wait to see you!`
    : "";

  const reminderMessage = confirmed
    ? `Reminder: Hi ${confirmed.customerName}, your ${serviceById(confirmed.serviceId)?.name} appointment is tomorrow, ${prettyDate(confirmed.date)} at ${confirmed.time}. Reply YES to confirm, or call us to reschedule.\n— Zuri Hair & Beauty`
    : "";

  const waChat = `https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent("Hello Zuri Hair & Beauty, I'd like to book an appointment.")}`;

  return (
    <main id="top">
      <header className="site-header">
        <div className="container">
          <a href="#top" aria-label="Zuri Hair & Beauty — back to top">
            <LogoMark />
          </a>
          <nav className="nav-links" aria-label="Main">
            <a href="#top">Home</a>
            <a href="#services">Services</a>
            <a href="#stylists">Stylists</a>
            <a href="#gallery">Gallery</a>
            <a href="#visit">Contact</a>
          </nav>
          <div className="header-actions">
            <span className="sample-badge">SAMPLE DEMO</span>
            <a className="header-phone" href="tel:+254700000000">
              <Phone size={16} />{SALON_PHONE_DISPLAY}
            </a>
            <a className="btn btn-primary btn-small header-cta" href="#book" onClick={(e) => { e.preventDefault(); openModal(); }}>
              Book Your Look
            </a>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy hero-anim">
            <p className="hero-eyebrow">WELCOME TO ZURI HAIR &amp; BEAUTY</p>
            <h1>
              Look good.
              <span className="rose-line">Feel good.</span>
              Booked in minutes.
            </h1>
            <p className="lead">
              Pick your service, pick your time — and get confirmed instantly.
              No DMs, no waiting for a call back, no guessing the price.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#book" onClick={(e) => { e.preventDefault(); openModal(); }}>
                Book Your Look
              </a>
              <a className="btn btn-ghost" href="#services">See services &amp; prices</a>
            </div>
            <div className="hero-proof">
              <span className="avatars" aria-hidden="true">
                {TESTIMONIALS.map((t) => (
                  <img key={t.name} src={t.avatar} alt="" width={72} height={72} loading="lazy" />
                ))}
              </span>
              <span>
                <span className="stars" aria-label="Rated 4.8 out of 5">
                  {[0, 1, 2, 3, 4].map((i) => (<Star key={i} size={14} fill="currentColor" strokeWidth={0} />))}
                </span>
                <br />
                Loved by <strong>500+ clients</strong> · 4.8/5
              </span>
            </div>
          </div>
          <div className="hero-photo-wrap hero-anim">
            <img className="hero-photo" src={HERO_PHOTO} alt={HERO_PHOTO_ALT} width={1000} height={1250} />
            <div className="stamp-badge" aria-hidden="true">
              <svg className="stamp-ring" viewBox="0 0 100 100">
                <defs>
                  <path id="stamp-circle" d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" fill="none" />
                </defs>
                <text>
                  <textPath href="#stamp-circle">TRENDING • NEW LOOKS • THIS SEASON • </textPath>
                </text>
              </svg>
              <span className="stamp-center">NEW<br />LOOKS</span>
            </div>
            <p className="hero-photo-chip">
              Knotless braids · from <strong>{formatPrice(serviceById("knotless-braids")?.priceKes ?? 350)}</strong>
            </p>
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Why Zuri Hair & Beauty">
        <div className="container">
          <div className="trust-item">
            <Gem size={22} />
            <div><h3>Premium Products</h3><p>Quality products, gentle on your hair and skin.</p></div>
          </div>
          <div className="trust-item">
            <Users size={22} />
            <div><h3>Expert Stylists</h3><p>Trained stylists who know their craft.</p></div>
          </div>
          <div className="trust-item">
            <Heart size={22} />
            <div><h3>Personalized Care</h3><p>Every visit is tailored to you.</p></div>
          </div>
          <div className="trust-item">
            <CalendarCheck size={22} />
            <div><h3>Easy Booking</h3><p>Book online in minutes, no phone calls.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="services">
        <div className="container">
          <p className="eyebrow">Our services</p>
          <h2 className="section-title">Luxury care for every you</h2>
          <p className="section-sub">
            From precision cuts to transformative colour, we bring out the best in your hair.
          </p>

          <div className="group-grid">
            {SERVICE_GROUPS.map((g) => (
              <a key={g.id} className="group-card" href="#prices">
                <img src={g.photo} alt={g.alt} width={900} height={1000} loading="lazy" />
                <span className="group-card-body">
                  <h3>{g.label}</h3>
                  <p>{g.blurb}</p>
                  <span className="group-link">View services <ArrowRight size={15} /></span>
                </span>
              </a>
            ))}
          </div>

          <div id="prices" style={{ scrollMarginTop: 90 }}>
            <div className="section-head" style={{ marginTop: 40 }}>
              <div>
                <p className="eyebrow">All services &amp; prices</p>
                <h2 className="section-title">Every price, up front</h2>
              </div>
            </div>
            <div className="sample-note">
              <strong>SAMPLE prices.</strong> These are demo prices for a fictional
              salon, shown so customers can see the cost before they ask. Not real
              prices for any real business.
            </div>
            <div className="price-list">
              {SERVICES.map((s) => (
                <div key={s.id} className="price-row">
                  <img src={s.photo} alt={s.photoAlt} width={128} height={128} loading="lazy" />
                  <div className="price-row-main">
                    <h3>{s.name}</h3>
                    <p>{s.category} · {formatDuration(s.durationMin)} · {s.description}</p>
                  </div>
                  <span className="price-row-price">{formatPrice(s.priceKes)}</span>
                  <button className="btn btn-outline btn-small" onClick={() => openModal({ service: s.id })}>
                    Book
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ paddingTop: 8 }}>
        <div className="container">
          <p className="eyebrow">How booking works</p>
          <h2 className="section-title">Three steps, no waiting</h2>
          <div className="how-grid">
            <article className="how-card">
              <span className="how-num">1</span>
              <h3>Pick your service</h3>
              <p>Choose what you want — braids, nails, facial or massage — with the price shown before you book.</p>
            </article>
            <article className="how-card">
              <span className="how-num">2</span>
              <h3>Pick your time</h3>
              <p>See the real diary. Taken times stay visible and can&apos;t be picked twice.</p>
            </article>
            <article className="how-card">
              <span className="how-num">3</span>
              <h3>Get confirmed on WhatsApp</h3>
              <p>Your booking is confirmed instantly, with a reminder the day before.</p>
            </article>
          </div>
          <div className="why-grid">
            <article className="why-card">
              <Tag size={20} />
              <h3>See the price first</h3>
              <p>Every service shows its price and how long it takes — before you ever message us.</p>
            </article>
            <article className="why-card">
              <CalendarCheck size={20} />
              <h3>Booked times stay visible</h3>
              <p>Taken slots stay on screen and can&apos;t be picked twice, so two customers never get promised the same chair.</p>
            </article>
            <article className="why-card">
              <MessageCircle size={20} />
              <h3>Confirmed instantly</h3>
              <p>You get a WhatsApp confirmation the second you book — no waiting a day for a call back.</p>
            </article>
            <article className="why-card">
              <BellRing size={20} />
              <h3>Reminders do the chasing</h3>
              <p>A day-before WhatsApp reminder and a small deposit to hold the slot — the chair stays full.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="before-after" style={{ paddingTop: 8 }}>
        <div className="container">
          <p className="eyebrow">Before &amp; after</p>
          <h2 className="section-title">Real transformations. Real confidence.</h2>
          <div
            className="ba-wrap"
            style={{ "--ba-pos": `${baPos}%` } as React.CSSProperties}
          >
            <img src={BEFORE_PHOTO} alt={BEFORE_PHOTO_ALT} width={1000} height={625} loading="lazy" />
            <img className="ba-after" src={AFTER_PHOTO} alt={AFTER_PHOTO_ALT} width={1000} height={625} loading="lazy" />
            <span className="ba-label before">BEFORE</span>
            <span className="ba-label after">AFTER</span>
            <span className="ba-divider" aria-hidden="true" />
            <span className="ba-handle" aria-hidden="true"><ChevronsLeftRight size={22} /></span>
            <input
              className="ba-range"
              type="range"
              min={0}
              max={100}
              value={baPos}
              onChange={(e) => setBaPos(Number(e.target.value))}
              aria-label="Compare before and after — drag to reveal the after photo"
            />
          </div>
          <p className="ba-caption">Drag the handle to compare the before and after.</p>
        </div>
      </section>

      <section className="section" id="stylists" style={{ paddingTop: 8 }}>
        <div className="container">
          <p className="eyebrow">Meet our talented stylists</p>
          <h2 className="section-title">The hands behind the looks</h2>
          <div className="stylist-grid">
            {STAFF.map((st) => (
              <article key={st.id} className="stylist-card">
                <img src={st.photo} alt={st.photoAlt} width={800} height={840} loading="lazy" />
                <div className="stylist-body">
                  <h3>{st.name}</h3>
                  <p className="role">{st.tagline} · {st.role}</p>
                  <button className="btn btn-primary btn-small" onClick={() => openModal({ staff: st.id })}>
                    Book with {st.name}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="testimonials" style={{ paddingTop: 8 }}>
        <div className="container">
          <p className="eyebrow">What our clients say</p>
          <h2 className="section-title">Loved by our clients</h2>
          <div className="testi-grid">
            {TESTIMONIALS.map((t) => (
              <article key={t.name} className="testi-card">
                <span className="testi-stars" aria-label="5 out of 5 stars">
                  {[0, 1, 2, 3, 4].map((i) => (<Star key={i} size={16} fill="currentColor" strokeWidth={0} />))}
                </span>
                <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
                <div className="testi-who">
                  <img src={t.avatar} alt="" width={88} height={88} loading="lazy" />
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.service}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="gallery" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Insta Glam</p>
              <h2 className="section-title">Fresh looks from our studio</h2>
            </div>
            <button
              className="btn btn-outline btn-small"
              onClick={() => setFollowing((f) => !f)}
              aria-pressed={following}
            >
              <Camera size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
              {following ? "Following @zurihair" : "Follow @zurihair"}
            </button>
          </div>
          <div className="gallery-grid">
            {GALLERY_PHOTOS.map((g, i) => (
              <div key={g.photo} className="gallery-item">
                <img src={g.photo} alt={g.alt} width={800} height={800} loading="lazy" />
                {g.tag && <span className="gallery-tag">{g.tag}</span>}
                <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                  Gallery photo {i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="cta-band">
            <h2>Ready to feel beautiful?</h2>
            <p>Book your appointment today and let us pamper you.</p>
            <a className="btn btn-white" href="#book" onClick={(e) => { e.preventDefault(); openModal(); }}>
              Book Your Look
            </a>
          </div>
        </div>
      </section>

      <footer className="site-footer" id="visit">
        <div className="container footer-grid">
          <div>
            <LogoMark />
            <p style={{ marginTop: 12 }}>Salon &amp; Spa — Kilimani, Nairobi</p>
            <p className="footer-note">
              This is a <strong>SAMPLE demo</strong> built to show how online booking
              works for a salon. Zuri Hair &amp; Beauty is a fictional salon; all services,
              prices, staff, phone numbers and bookings are sample data. No real
              business is represented here.
            </p>
          </div>
          <div>
            <h3>Visit us</h3>
            <p>Kilimani, Nairobi, Kenya</p>
            <p>Open Mon–Sat, 9:00–18:00 · Closed Sundays</p>
            <p><a href="tel:+254700000000">{SALON_PHONE_DISPLAY}</a></p>
            <p>
              <a href={waChat} target="_blank" rel="noreferrer">
                Chat on WhatsApp
              </a>
            </p>
          </div>
          <div>
            <h3>Book</h3>
            <p><a href="#services">Services &amp; prices</a></p>
            <p>
              <a href="#book" onClick={(e) => { e.preventDefault(); openModal(); }}>
                Book an appointment
              </a>
            </p>
            <p>Deposit {formatPrice(DEPOSIT_KES)} to hold your slot · M-Pesa or in store</p>
            <p><a href="/admin">Salon admin demo</a> · <a href="/customer">My bookings demo</a></p>
          </div>
        </div>
      </footer>

      <a
        className="wa-float"
        href={waChat}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Zuri Hair & Beauty on WhatsApp"
      >
        <MessageCircle size={26} />
      </a>

      {modalOpen && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div
            className="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Book an appointment"
            tabIndex={-1}
            ref={dialogRef}
            onKeyDown={onDialogKeyDown}
          >
            <div className="modal-head">
              <div>
                <h2>Book an appointment</h2>
                <p>Zuri Hair &amp; Beauty · Kilimani, Nairobi · Times are Nairobi time (EAT)</p>
              </div>
              <button className="modal-close" onClick={closeModal} aria-label="Close booking">
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="booking-box">
                {step < 5 && (
                  <div className="steps" aria-label="Booking steps">
                    <span className={`step-pill ${step === 1 ? "active" : "done"}`}><span className="step-n">1</span> Service</span>
                    <span className={`step-pill ${step === 2 ? "active" : step > 2 ? "done" : ""}`}><span className="step-n">2</span> Stylist</span>
                    <span className={`step-pill ${step === 3 ? "active" : step > 3 ? "done" : ""}`}><span className="step-n">3</span> Date &amp; time</span>
                    <span className={`step-pill ${step === 4 ? "active" : ""}`}><span className="step-n">4</span> Confirm</span>
                  </div>
                )}

                {step === 1 && (
                  <>
                    <h3>Step 1 — Choose a service</h3>
                    <div className="pick-grid">
                      {SERVICES.map((s) => (
                        <button key={s.id} className="pick-card" onClick={() => pickService(s.id)}>
                          <img className="pick-thumb" src={s.photo} alt="" width={112} height={112} loading="lazy" />
                          <span className="pick-text">
                            <h4>{s.name}</h4>
                            <p>{s.category} · {formatDuration(s.durationMin)}</p>
                            <span className="price">{formatPrice(s.priceKes)}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {step === 2 && service && (
                  <>
                    <h3>Step 2 — Who would you like?</h3>
                    <p style={{ color: "var(--ink-soft)", fontSize: 14 }}>
                      {service.name} · {formatPrice(service.priceKes)} · {formatDuration(service.durationMin)}
                    </p>
                    {preferredStaffId && !staffOptions.some((s) => s.id === preferredStaffId) && (
                      <p style={{ fontSize: 14, color: "var(--muted-fg)" }}>
                        {staffById(preferredStaffId)?.name} doesn&apos;t offer {service.name} — pick a stylist below.
                      </p>
                    )}
                    <div className="pick-grid">
                      {staffOptions[0] && (
                        <button
                          className="pick-card"
                          onClick={() => pickStaff(staffOptions[0].id)}
                        >
                          <span className="pick-thumb pick-thumb-icon"><Users size={24} /></span>
                          <span className="pick-text">
                            <h4>Any stylist</h4>
                            <p>Whoever is free soonest for this service</p>
                          </span>
                        </button>
                      )}
                      {staffOptions.map((st) => (
                        <button key={st.id} className="pick-card" onClick={() => pickStaff(st.id)}>
                          <img className="pick-thumb" src={st.photo} alt={st.photoAlt} width={112} height={112} loading="lazy" />
                          <span className="pick-text">
                            <h4>{st.name}</h4>
                            <p>{st.role}</p>
                            {preferredStaffId === st.id && <span className="pick-flag">Your pick</span>}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-small" onClick={() => setStep(1)}>← Back to services</button>
                    </div>
                  </>
                )}

                {step === 3 && service && staff && (
                  <>
                    <h3>Step 3 — Pick a date &amp; time</h3>
                    <p style={{ color: "var(--ink-soft)", fontSize: 14 }}>
                      {service.name} with {staff.name} · {formatDuration(service.durationMin)} · Booked times stay visible, dashed and struck through — they can&apos;t be picked twice.
                    </p>
                    <div className="cal-wrap">
                      <div>
                        <div className="cal-head">
                          <button className="cal-nav" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
                          <h3>{MONTH_NAMES[calMonth.month]} {calMonth.year}</h3>
                          <button className="cal-nav" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
                        </div>
                        <div className="cal-grid">
                          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                            <div key={i} className="cal-dow">{d}</div>
                          ))}
                          {Array.from({ length: firstDow }).map((_, i) => (
                            <div key={`blank-${i}`} />
                          ))}
                          {days.map((d) => {
                            const key = toDateKey(d);
                            const past = isPastDay(d);
                            const isSunday = d.getDay() === 0;
                            const hasBookings = bookings.some(
                              (b) => b.date === key && b.staffId === staff.id && b.status !== "cancelled"
                            );
                            const full = !past && !TIME_SLOTS.some((slot) =>
                              isSlotFree(bookings, staff.id, key, slot, service.durationMin)
                            );
                            return (
                              <button
                                key={key}
                                className={`cal-day ${past ? "past" : ""} ${full ? "full" : ""} ${isSunday ? "closed" : ""} ${isToday(d) ? "today" : ""} ${dateKey === key ? "selected" : ""} ${hasBookings ? "has-bookings" : ""}`}
                                disabled={past || full || isSunday}
                                onClick={() => pickDate(d)}
                                title={isSunday ? "Closed Sundays" : isToday(d) ? "Today" : undefined}
                              >
                                {d.getDate()}
                              </button>
                            );
                          })}
                        </div>
                        <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 10 }}>
                          ● Today &nbsp;·&nbsp; Rose outline = {staff.name} already has bookings that day &nbsp;·&nbsp; Dashed + struck through = fully booked &nbsp;·&nbsp; Greyed out = closed Sundays
                        </p>
                      </div>
                      <div>
                        <h3 style={{ fontSize: 18 }}>
                          {dateKey ? prettyDate(dateKey) : "Pick a date first"}
                        </h3>
                        {dateKey && (
                          <div className="slot-list">
                            {TIME_SLOTS.map((slot) => {
                              const isTaken = taken.has(slot);
                              const fits = service ? isSlotFree(bookings, staff.id, dateKey, slot, service.durationMin) : false;
                              const unavailable = isTaken || !fits;
                              return (
                                <button
                                  key={slot}
                                  className={`slot-btn ${unavailable ? "taken" : ""} ${time === slot ? "selected" : ""}`}
                                  disabled={unavailable}
                                  onClick={() => setTime(slot)}
                                >
                                  <span>{slot}</span>
                                  <span className="slot-tag">
                                    {time === slot ? "Selected" : unavailable ? "Booked" : "Available"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-small" onClick={() => setStep(2)}>← Back to stylist</button>
                    </div>
                  </>
                )}

                {step === 4 && service && staff && dateKey && time && (
                  <>
                    <h3>Step 4 — Review your booking</h3>
                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="cust-name">Your name</label>
                        <input id="cust-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grace Muthoni" autoComplete="name" />
                      </div>
                      <div className="field">
                        <label htmlFor="cust-phone">WhatsApp number</label>
                        <input id="cust-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +254 700 000 000" inputMode="tel" autoComplete="tel" />
                      </div>
                    </div>
                    <div className="terms-box">
                      <h4>Before you confirm — deposit &amp; terms</h4>
                      <p>
                        A {formatPrice(DEPOSIT_KES)} deposit holds your slot. You can
                        pay it now by M-Pesa, or pay it in store when you arrive.
                      </p>
                      <div className="pay-choice">
                        <label>
                          <input
                            type="radio"
                            name="pay-choice"
                            checked={payChoice === "now"}
                            onChange={() => setPayChoice("now")}
                          />
                          Pay {formatPrice(DEPOSIT_KES)} deposit now (M-Pesa demo — no real money moves in this demo)
                        </label>
                        <label>
                          <input
                            type="radio"
                            name="pay-choice"
                            checked={payChoice === "store"}
                            onChange={() => setPayChoice("store")}
                          />
                          Pay in store — deposit due when I arrive
                        </label>
                      </div>
                      {payChoice === "now" && (
                        <div className="field" style={{ marginBottom: 0 }}>
                          <label>
                            <input
                              type="checkbox"
                              checked={depositPaid}
                              onChange={(e) => setDepositPaid(e.target.checked)}
                              style={{ width: "auto", marginRight: 8 }}
                            />
                            I have paid the {formatPrice(DEPOSIT_KES)} deposit
                          </label>
                        </div>
                      )}
                      <p style={{ marginTop: 10, marginBottom: 0 }}>
                        You can cancel or reschedule free of charge up to 24 hours
                        before your appointment. If you don&apos;t show up without
                        telling us, the {formatPrice(DEPOSIT_KES)} deposit is kept to
                        cover the empty chair.
                      </p>
                    </div>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-small" onClick={() => setStep(3)}>← Back to date &amp; time</button>
                    </div>
                  </>
                )}

                {step === 5 && confirmed && (
                  <>
                    <div className="confirm-card">
                      <h3><CheckCircle2 size={22} /> You&apos;re booked!</h3>
                      <p>
                        Your appointment is confirmed instantly — no waiting for a call
                        back. Your reference is <strong>{confirmed.ref}</strong>.
                      </p>
                      <table className="summary-table">
                        <tbody>
                          <tr><td>Service</td><td>{serviceById(confirmed.serviceId)?.name}</td></tr>
                          <tr><td>Stylist</td><td>{staffById(confirmed.staffId)?.name}</td></tr>
                          <tr><td>Date</td><td>{prettyDate(confirmed.date)}</td></tr>
                          <tr><td>Time</td><td>{confirmed.time}</td></tr>
                          <tr><td>Price</td><td>{formatPrice(serviceById(confirmed.serviceId)?.priceKes ?? 0)}</td></tr>
                          <tr><td>Deposit</td><td>{formatPrice(DEPOSIT_KES)} — {confirmed.depositPaid ? "paid" : "to be paid"}</td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="whatsapp-box">
                      <h4>WhatsApp confirmation — what the customer receives</h4>
                      <div className="wa-bubble">
                        {waMessage}
                        <span className="wa-time">now ✓✓</span>
                      </div>
                      <div className="row-actions">
                        <a
                          className="btn btn-green btn-small"
                          href={`https://wa.me/${confirmed.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(waMessage)}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open in WhatsApp
                        </a>
                      </div>
                    </div>

                    <div className={`deposit-box ${confirmed.depositPaid ? "paid" : ""}`}>
                      <h4 style={{ marginTop: 0 }}>Deposit — {formatPrice(DEPOSIT_KES)} to hold your slot</h4>
                      {confirmed.depositPaid ? (
                        <p>Deposit marked as paid (demo). Your slot is held — nobody else can book it.</p>
                      ) : (
                        <>
                          <p>
                            In the real salon, the customer pays {formatPrice(DEPOSIT_KES)} by
                            M-Pesa to hold the slot. No deposit, no hold — so empty chairs cost
                            the salon nothing.
                          </p>
                          <button
                            className="btn btn-primary btn-small"
                            onClick={() => {
                              const all = loadBookings().map((b) =>
                                b.id === confirmed.id ? { ...b, depositPaid: true } : b
                              );
                              setBookings(all);
                              setConfirmed({ ...confirmed, depositPaid: true });
                              if (typeof window !== "undefined") {
                                window.localStorage.setItem("zuri_bookings_v1", JSON.stringify(all));
                              }
                            }}
                          >
                            Simulate M-Pesa payment — {formatPrice(DEPOSIT_KES)}
                          </button>
                        </>
                      )}
                    </div>

                    <div className="reminder-box">
                      <h4 style={{ marginTop: 0 }}>Day-before reminder — sent automatically</h4>
                      <p style={{ fontSize: 14, color: "var(--ink-soft)" }}>
                        The day before the appointment, the customer gets this WhatsApp
                        automatically, so the chair is never empty without warning:
                      </p>
                      <div className="wa-bubble">{reminderMessage}</div>
                    </div>

                    <div className="row-actions">
                      <button className="btn btn-primary" onClick={startOver}>Book another appointment</button>
                      <button className="btn btn-ghost" onClick={closeModal}>Done</button>
                    </div>
                  </>
                )}
              </div>

              <aside className="modal-summary" aria-label="Your booking summary">
                <h3>Your booking</h3>
                <table className="summary-table">
                  <tbody>
                    <tr><td>Service</td><td>{service ? service.name : "—"}</td></tr>
                    <tr><td>Stylist</td><td>{staff ? staff.name : "—"}</td></tr>
                    <tr><td>Date</td><td>{dateKey ? prettyDate(dateKey) : "—"}</td></tr>
                    <tr><td>Time</td><td>{time ?? "—"}</td></tr>
                    <tr><td>Duration</td><td>{service ? formatDuration(service.durationMin) : "—"}</td></tr>
                    <tr><td>Price</td><td>{service ? formatPrice(service.priceKes) : "—"}</td></tr>
                    <tr><td>Deposit (pay now)</td><td>{formatPrice(DEPOSIT_KES)}</td></tr>
                  </tbody>
                </table>
                {service && (
                  <p style={{ fontSize: 14, margin: "0 0 4px" }}>
                    Pay {formatPrice(DEPOSIT_KES)} now, {formatPrice(service.priceKes - DEPOSIT_KES)} in store.
                  </p>
                )}
                {step >= 3 && step < 5 && (
                  <button
                    className="btn btn-primary"
                    disabled={!summaryReady}
                    onClick={advanceFromSummary}
                  >
                    {step === 4 ? "Confirm Booking" : "Continue"}
                  </button>
                )}
                {step < 3 && (
                  <p style={{ fontSize: 14, color: "var(--ink-soft)", margin: "0 0 4px" }}>
                    {step === 1 ? "Choose a service to get started." : "Choose a stylist to continue."}
                  </p>
                )}
                {step === 5 && (
                  <button className="btn btn-primary" onClick={closeModal}>Done</button>
                )}
                <p className="modal-summary-note">
                  Free cancellation up to 24 hours before. No-show fee {formatPrice(750)}.
                </p>
              </aside>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
