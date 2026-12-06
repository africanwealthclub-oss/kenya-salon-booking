"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Heart,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Settings,
  Star,
  User,
} from "lucide-react";
import {
  CUSTOMER_PAST,
  CUSTOMER_UPCOMING,
  SALON_PHONE_DISPLAY,
  SALON_WHATSAPP,
  TIME_SLOTS,
  formatPrice,
  serviceById,
  staffById,
  type CustomerDemoBooking,
} from "../../lib/data";
import {
  cancelBooking,
  isSlotFree,
  loadBookings,
  prettyDate,
  todayKey,
  type Booking,
} from "../../lib/bookings";

function LogoMark() {
  return (
    <span className="logo" aria-label="Zuri Hair & Beauty">
      <span className="logo-badge">Z&amp;B</span>
      <span className="logo-word">
        Zuri Hair &amp; Beauty
        <small>SALON &amp; SPA</small>
      </span>
    </span>
  );
}

export default function CustomerPage() {
  const [mounted, setMounted] = useState(false);
  const [upcoming, setUpcoming] = useState<CustomerDemoBooking[]>(CUSTOMER_UPCOMING);
  const [liveBookings, setLiveBookings] = useState<Booking[]>([]);
  const [query, setQuery] = useState("");
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [waReminders, setWaReminders] = useState(true);
  const [smsReminders, setSmsReminders] = useState(false);

  useEffect(() => {
    setLiveBookings(loadBookings());
    setMounted(true);
  }, []);

  const today = todayKey();
  const refreshLive = () => setLiveBookings(loadBookings());

  const q = query.trim().toLowerCase();
  const matchQ = (b: CustomerDemoBooking) => {
    if (!q) return true;
    const svc = serviceById(b.serviceId)?.name ?? "";
    const stf = staffById(b.staffId)?.name ?? "";
    return `${svc} ${stf} ${b.dateLabel}`.toLowerCase().includes(q);
  };
  const shownUpcoming = upcoming.filter(matchQ);
  const shownPast = CUSTOMER_PAST.filter(matchQ);

  const liveUpcoming = useMemo(
    () =>
      liveBookings
        .filter((b) => b.status === "confirmed" && b.date >= today)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [liveBookings, today]
  );

  const nextVisit = upcoming.length > 0 ? [...upcoming].sort((a, b) => a.date.localeCompare(b.date))[0] : null;

  const startReschedule = (b: CustomerDemoBooking) => {
    setReschedulingId(b.id);
    setNewDate(b.date);
    setNewTime(null);
    setNotice("");
  };

  const saveReschedule = (b: CustomerDemoBooking) => {
    if (!newDate || !newTime) return;
    if (newDate < today) {
      setNotice("Pick a date from today onwards.");
      return;
    }
    if (isSundayKey(newDate)) {
      setNotice("The salon is closed on Sundays — pick another day.");
      return;
    }
    if (!isSlotFree(liveBookings, b.staffId, newDate, newTime, b.durationMin)) {
      setNotice("That slot is already taken — pick another time.");
      return;
    }
    setUpcoming((list) =>
      list.map((x) =>
        x.id === b.id ? { ...x, date: newDate, time: newTime, dateLabel: prettyDate(newDate) } : x
      )
    );
    setReschedulingId(null);
    setNotice(
      `Moved to ${prettyDate(newDate)} at ${newTime}. In the real system a WhatsApp update would go out automatically.`
    );
  };

  const doCancel = (b: CustomerDemoBooking) => {
    setUpcoming((list) => list.filter((x) => x.id !== b.id));
    setNotice(
      `${serviceById(b.serviceId)?.name ?? "Booking"} on ${b.dateLabel} cancelled. The slot is free again for other customers.`
    );
  };

  const isSundayKey = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d).getDay() === 0;
  };

  const waChat = `https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent("Hello Zuri Hair & Beauty, I need to change my booking.")}`;

  return (
    <div className="dash">
      <aside className="dash-sidebar" aria-label="Customer navigation">
        <Link href="/" style={{ textDecoration: "none" }}>
          <LogoMark />
        </Link>
        <p className="dash-menu-label">CUSTOMER · SAMPLE</p>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 8px 16px" }}>
          Signed in as <strong style={{ color: "#fff" }}>Wanjiru Mwangi</strong> · demo customer
        </p>
        <nav className="dash-nav">
          <Link href="/customer" className="active">
            <CalendarDays size={18} /> My Bookings
          </Link>
          <Link href="/#book">
            <Plus size={18} /> Book Appointment
          </Link>
          <Link href="#profile">
            <User size={18} /> My Profile
          </Link>
          <Link href="#settings">
            <Settings size={18} /> Settings
          </Link>
        </nav>
        <div className="dash-sidebar-foot">
          <div className="dash-login-note">
            <strong>DEMO CUSTOMER</strong>
            Wanjiru Mwangi · demo customer
            <br />
            <span style={{ fontSize: 12, opacity: 0.75 }}>
              No real sign-in in this demo — the page opens directly with sample bookings.
            </span>
          </div>
        </div>
      </aside>

      <div className="dash-main">
        <div className="dash-topbar">
          <div className="dash-topbar-main">
            <h1>My Bookings</h1>
            <p className="topbar-sub">Your upcoming appointments, in one place.</p>
          </div>
          <span className="pill pill-sample">SAMPLE DEMO</span>
          <input
            className="dash-search"
            type="search"
            placeholder="Search your bookings…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search your bookings"
          />
          <Link className="btn btn-primary btn-small" href="/#book">
            <Plus size={16} style={{ verticalAlign: "-3px", marginRight: 4 }} /> Book New Appointment
          </Link>
        </div>

        <nav className="dash-mobile-nav" aria-label="Customer navigation">
          <Link href="/customer" className="active">My Bookings</Link>
          <Link href="/#book">Book Appointment</Link>
          <Link href="#profile">My Profile</Link>
          <Link href="#settings">Settings</Link>
        </nav>

        <div className="dash-content">
          <div className="kpi-grid">
            <div className="kpi-card">
              <p className="kpi-label">UPCOMING</p>
              <p className="kpi-value">{upcoming.length}</p>
              <p className="kpi-delta">appointments booked</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">VISITS</p>
              <p className="kpi-value">12</p>
              <p className="kpi-delta">since Nov 2025</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">TOTAL SPENT</p>
              <p className="kpi-value">{formatPrice(32100)}</p>
              <p className="kpi-delta">across 12 visits</p>
            </div>
          </div>

          {notice && (
            <p style={{ background: "var(--primary-soft)", border: "1px solid var(--primary)", borderRadius: 10, padding: "10px 14px", margin: "0 0 16px" }}>
              {notice}
            </p>
          )}

          <div className="dash-grid">
            <div className="dash-stack">
              <section className="panel" id="upcoming">
                <div className="panel-head">
                  <div>
                    <h2>Upcoming bookings</h2>
                    <p className="panel-sub">Sample bookings for demo customer Wanjiru Mwangi.</p>
                  </div>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                {shownUpcoming.length === 0 ? (
                  <p style={{ color: "var(--muted-fg)" }}>
                    {q ? `No bookings match “${query}”.` : "No upcoming appointments. Book one and it will show up here."}
                  </p>
                ) : (
                  shownUpcoming.map((b) => {
                    const svc = serviceById(b.serviceId);
                    const stf = staffById(b.staffId);
                    const isRescheduling = reschedulingId === b.id;
                    return (
                      <div key={b.id} className="cust-item">
                        {svc && <img className="cust-thumb" src={svc.photo} alt={svc.photoAlt} width={144} height={144} loading="lazy" />}
                        <div className="cust-item-main">
                          <h4>{svc?.name ?? b.serviceId}</h4>
                          <p>
                            {b.dateLabel} at {b.time} · with {stf?.name ?? b.staffId}
                          </p>
                          <p>
                            Deposit: {b.depositPaid ? "paid" : "not paid yet"} · Ref ZH-{b.id.toUpperCase()}
                          </p>
                          {isRescheduling && (
                            <div style={{ marginTop: 12 }}>
                              <div className="field">
                                <label htmlFor={`rs-date-${b.id}`}>New date</label>
                                <input
                                  id={`rs-date-${b.id}`}
                                  type="date"
                                  value={newDate}
                                  min={today}
                                  onChange={(e) => { setNewDate(e.target.value); setNewTime(null); }}
                                />
                              </div>
                              {newDate && (isSundayKey(newDate) ? (
                                <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 10 }}>The salon is closed on Sundays — no times available. Pick another day.</p>
                              ) : (
                                <div className="slot-list">
                                  {TIME_SLOTS.map((slot) => {
                                    const fits = isSlotFree(liveBookings, b.staffId, newDate, slot, b.durationMin);
                                    return (
                                      <button
                                        key={slot}
                                        className={`slot-btn ${!fits ? "taken" : ""} ${newTime === slot ? "selected" : ""}`}
                                        disabled={!fits}
                                        onClick={() => setNewTime(slot)}
                                      >
                                        <span>{slot}</span>
                                        <span className="slot-tag">{!fits ? "Booked" : newTime === slot ? "Selected" : "Available"}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                              <div className="row-actions">
                                <button className="btn btn-primary btn-small" disabled={!newDate || !newTime} onClick={() => saveReschedule(b)}>
                                  Save new time
                                </button>
                                <button className="btn btn-ghost btn-small" onClick={() => setReschedulingId(null)}>Keep as is</button>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="cust-item-side">
                          <span className="price">{formatPrice(b.priceKes)}</span>
                          <span className={`pill ${b.status === "CONFIRMED" ? "pill-confirmed" : "pill-pending"}`}>
                            {b.status}
                          </span>
                          {!isRescheduling && (
                            <div className="cust-actions">
                              <button className="link-btn" onClick={() => startReschedule(b)}>Reschedule</button>
                              <button className="link-btn" onClick={() => doCancel(b)}>Cancel</button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              <section className="panel" id="past">
                <div className="panel-head">
                  <div>
                    <h2>Past bookings</h2>
                    <p className="panel-sub">Completed visits — book the same again in one tap.</p>
                  </div>
                </div>
                {shownPast.map((b) => {
                  const svc = serviceById(b.serviceId);
                  const stf = staffById(b.staffId);
                  return (
                    <div key={b.id} className="cust-item">
                      {svc && <img className="cust-thumb" src={svc.photo} alt={svc.photoAlt} width={144} height={144} loading="lazy" />}
                      <div className="cust-item-main">
                        <h4>{svc?.name ?? b.serviceId}</h4>
                        <p>
                          {b.dateLabel} at {b.time} · with {stf?.name ?? b.staffId}
                        </p>
                      </div>
                      <div className="cust-item-side">
                        <span className="price">{formatPrice(b.priceKes)}</span>
                        <span className="pill pill-confirmed">COMPLETED</span>
                        <div className="cust-actions">
                          <Link className="link-btn" href={`/#book?service=${b.serviceId}`}>Rebook</Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>

              {mounted && liveUpcoming.length > 0 && (
                <section className="panel" id="live">
                  <div className="panel-head">
                    <div>
                      <h2>Bookings made in this browser</h2>
                      <p className="panel-sub">
                        Appointments booked from the public page on this device — they live in the salon&apos;s diary too.
                      </p>
                    </div>
                  </div>
                  {liveUpcoming.map((b) => (
                    <div key={b.id} className="booking-row">
                      <div className="row-top">
                        <h4>{serviceById(b.serviceId)?.name}</h4>
                        <span className="tag tag-confirmed">Confirmed</span>
                      </div>
                      <p className="meta">
                        {prettyDate(b.date)} at {b.time} · with {staffById(b.staffId)?.name} ·{" "}
                        {formatPrice(serviceById(b.serviceId)?.priceKes ?? 0)} · Ref {b.ref}
                      </p>
                      <div className="row-actions">
                        <button
                          className="btn btn-ghost btn-small"
                          onClick={() => {
                            cancelBooking(b.id);
                            refreshLive();
                          }}
                        >
                          Cancel booking
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </div>

            <div className="dash-stack">
              <section className="panel" id="next-visit">
                <div className="panel-head">
                  <h2>Your next visit</h2>
                </div>
                {nextVisit ? (
                  <>
                    <p style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700 }}>
                      {serviceById(nextVisit.serviceId)?.name}
                    </p>
                    <p style={{ margin: "0 0 4px", color: "var(--muted-fg)" }}>
                      {nextVisit.dateLabel} at {nextVisit.time} · with {staffById(nextVisit.staffId)?.name}
                    </p>
                    <p style={{ margin: "0 0 12px" }}>{formatPrice(nextVisit.priceKes)} · Deposit {nextVisit.depositPaid ? "paid" : "not paid yet"}</p>
                    <Link className="btn btn-primary btn-small" href="/#book">Book another visit</Link>
                  </>
                ) : (
                  <p style={{ color: "var(--muted-fg)" }}>No upcoming visits — book one and it will show up here.</p>
                )}
              </section>

              <section className="panel" id="favourite">
                <div className="panel-head">
                  <h2>Favourite stylist</h2>
                </div>
                {(() => {
                  const fav = staffById("njeri");
                  if (!fav) return null;
                  return (
                    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                      <img className="avatar-round" src={fav.photo} alt={fav.photoAlt} width={112} height={112} loading="lazy" />
                      <div>
                        <p style={{ margin: "0 0 2px", fontSize: 17, fontWeight: 700 }}>{fav.name}</p>
                        <p style={{ margin: "0 0 2px", color: "var(--muted-fg)", fontSize: 14 }}>{fav.tagline} · {fav.role}</p>
                        <p style={{ margin: "0 0 8px", fontSize: 14 }}>
                          <Star size={14} fill="currentColor" strokeWidth={0} style={{ color: "var(--gold)", verticalAlign: "-2px" }} /> 4.9 · 8 of your 12 visits
                        </p>
                        <Link className="btn btn-outline btn-small" href="/#book?staff=njeri">Book with {fav.name}</Link>
                      </div>
                    </div>
                  );
                })()}
              </section>

              <section className="panel" id="change">
                <div className="panel-head">
                  <h2>Need to change something?</h2>
                </div>
                <p style={{ marginTop: 0, color: "var(--muted-fg)", fontSize: 14 }}>
                  Message or call the salon and we&apos;ll sort it — no need to come in.
                </p>
                <div className="row-actions" style={{ marginTop: 0 }}>
                  <a className="btn btn-green btn-small" href={waChat} target="_blank" rel="noreferrer">
                    <MessageCircle size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} /> WhatsApp us
                  </a>
                  <a className="btn btn-outline btn-small" href={`tel:${SALON_PHONE_DISPLAY.replace(/\s/g, "")}`}>
                    <Phone size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} /> {SALON_PHONE_DISPLAY}
                  </a>
                </div>
                <p style={{ fontSize: 13, color: "var(--muted-fg)", marginBottom: 0 }}>
                  <Clock size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                  Open Mon–Sat, 9:00–18:00 · Free cancellation up to 24 hours before.
                </p>
              </section>

              <section className="panel" id="profile">
                <div className="panel-head">
                  <h2>My profile</h2>
                </div>
                <dl style={{ margin: 0, display: "grid", gap: 8, fontSize: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>Name</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>Wanjiru Mwangi</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>WhatsApp</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>+254 711 111 223</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>Favourite stylist</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>Njeri</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>Member since</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>Nov 2025</dd>
                  </div>
                </dl>
              </section>

              <section className="panel" id="settings">
                <div className="panel-head">
                  <h2>Settings</h2>
                  <span className="pill pill-sample">SAMPLE</span>
                </div>
                <label style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                  <input type="checkbox" checked={waReminders} onChange={(e) => setWaReminders(e.target.checked)} />
                  WhatsApp reminders — day-before reminder for every booking
                </label>
                <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <input type="checkbox" checked={smsReminders} onChange={(e) => setSmsReminders(e.target.checked)} />
                  SMS reminders
                </label>
                <p style={{ fontSize: 13, color: "var(--muted-fg)", marginBottom: 0 }}>
                  <Heart size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                  These switches are part of the demo — they don&apos;t change real settings.
                </p>
              </section>
            </div>
          </div>

          <p className="dash-foot">
            Zuri Hair &amp; Beauty customer demo — sample data only. Wanjiru Mwangi is a fictional demo customer; bookings are
            sample data, and any appointment you book on the public page is stored only in this browser.
          </p>
        </div>
      </div>
    </div>
  );
}
