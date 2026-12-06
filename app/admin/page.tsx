"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Settings,
  Tag,
  UserCog,
  Users,
} from "lucide-react";
import {
  REBOOK_ROWS,
  REVENUE_MONTHS,
  SNAPSHOT,
  STAFF,
  TIME_SLOTS,
  TOP_SERVICES,
  formatPrice,
  serviceById,
  staffById,
} from "../../lib/data";
import {
  cancelBooking,
  loadBookings,
  prettyDate,
  takenSlots,
  todayKey,
  updateBooking,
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

const NAV = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, active: true },
  { label: "Appointments", href: "#upcoming", icon: CalendarDays },
  { label: "Clients", href: "#customers", icon: Users },
  { label: "Services & Prices", href: "/#services", icon: Tag },
  { label: "Staff", href: "/#stylists", icon: UserCog },
  { label: "Reports", href: "#revenue", icon: BarChart3 },
  { label: "Settings", href: "#settings", icon: Settings },
];

export default function AdminPage() {
  const [mounted, setMounted] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [query, setQuery] = useState("");
  const [calDay, setCalDay] = useState(todayKey());
  const [remindersOn, setRemindersOn] = useState(true);
  const [depositRequired, setDepositRequired] = useState(true);
  const [greeting, setGreeting] = useState("Good morning");

  useEffect(() => {
    setBookings(loadBookings());
    setMounted(true);
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
  }, []);

  const refresh = () => setBookings(loadBookings());

  const today = todayKey();
  const upcoming = useMemo(
    () =>
      bookings
        .filter((b) => b.date >= today && b.status !== "cancelled")
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [bookings, today]
  );
  const todays = useMemo(
    () => bookings.filter((b) => b.date === today && b.status !== "cancelled"),
    [bookings, today]
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return upcoming;
    return upcoming.filter((b) => {
      const svc = serviceById(b.serviceId)?.name ?? "";
      const stf = staffById(b.staffId)?.name ?? "";
      return [b.customerName, b.customerPhone, svc, stf, b.ref]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [upcoming, query]);

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; visits: number; last: string; spent: number }>();
    for (const b of bookings) {
      if (b.status === "cancelled") continue;
      const key = b.customerPhone || b.customerName;
      const prev = map.get(key);
      const price = serviceById(b.serviceId)?.priceKes ?? 0;
      if (prev) {
        prev.visits += 1;
        prev.spent += price;
        if (b.date > prev.last) prev.last = b.date;
      } else {
        map.set(key, { name: b.customerName, phone: b.customerPhone, visits: 1, last: b.date, spent: price });
      }
    }
    return [...map.values()].sort((a, b) => b.visits - a.visits);
  }, [bookings]);

  const maxRevenue = Math.max(...REVENUE_MONTHS.map((m) => m.value));

  const shiftCalDay = (delta: number) => {
    const [y, m, d] = calDay.split("-").map(Number);
    const dt = new Date(y, m - 1, d + delta);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    setCalDay(key);
  };

  return (
    <div className="dash">
      <aside className="dash-sidebar" aria-label="Admin navigation">
        <Link href="/" style={{ textDecoration: "none" }}>
          <LogoMark />
        </Link>
        <p className="dash-menu-label">MENU</p>
        <nav className="dash-nav">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} className={item.active ? "active" : ""}>
              <item.icon size={18} /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="dash-sidebar-foot">
          <div className="dash-login-note">
            <strong>DEMO LOGIN</strong>
            <code>demo@zurihair.co.ke</code>
            <br />
            <code>demo123</code>
            <br />
            <span style={{ fontSize: 12, opacity: 0.75 }}>
              No sign-in wall in this demo — the dashboard opens directly.
            </span>
          </div>
        </div>
      </aside>

      <div className="dash-main">
        <div className="dash-topbar">
          <div className="dash-topbar-main">
            <h1>{greeting}, Wanjiru</h1>
            <p className="topbar-sub">Here&apos;s what&apos;s happening at the salon today.</p>
          </div>
          <input
            className="dash-search"
            type="search"
            placeholder="Search bookings, clients…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search bookings and clients"
          />
          <Link className="btn btn-primary btn-small" href="/#book">
            <Plus size={16} style={{ verticalAlign: "-3px", marginRight: 4 }} /> New Appointment
          </Link>
        </div>

        <nav className="dash-mobile-nav" aria-label="Admin navigation">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} className={item.active ? "active" : ""}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="dash-content">
          <div className="kpi-grid">
            <div className="kpi-card">
              <p className="kpi-label">TODAY&apos;S APPOINTMENTS</p>
              <p className="kpi-value">12</p>
              <p className="kpi-delta up">↑ 2 more than yesterday</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">TOTAL CLIENTS</p>
              <p className="kpi-value">248</p>
              <p className="kpi-delta up">↑ 18 new this month</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">TODAY&apos;S REVENUE</p>
              <p className="kpi-value">{formatPrice(18500)}</p>
              <p className="kpi-delta up">↑ {formatPrice(4800)} collected so far</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">PENDING PAYMENTS</p>
              <p className="kpi-value">5</p>
              <p className="kpi-delta warn">2 overdue — chase today</p>
            </div>
          </div>

          <div className="dash-grid">
            <div className="dash-stack">
              <section className="panel" id="upcoming">
                <div className="panel-head">
                  <div>
                    <h2>Upcoming Appointments</h2>
                    <p className="panel-sub">
                      Live demo diary — bookings made on this site in this browser appear here.
                    </p>
                  </div>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                {mounted && filtered.length === 0 ? (
                  <p style={{ color: "var(--muted-fg)" }}>
                    {query
                      ? `No bookings match “${query}”.`
                      : "No upcoming appointments yet — book one from the public page and it will show up here."}
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Client</th>
                          <th>Service</th>
                          <th>Stylist</th>
                          <th>Date</th>
                          <th>Time</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.slice(0, 8).map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.customerName}</strong>
                              <br />
                              <span style={{ color: "var(--muted-fg)", fontSize: 12 }}>{b.customerPhone}</span>
                            </td>
                            <td>{serviceById(b.serviceId)?.name ?? b.serviceId}</td>
                            <td>{staffById(b.staffId)?.name ?? b.staffId}</td>
                            <td>{prettyDate(b.date)}</td>
                            <td>{b.time}</td>
                            <td>
                              <span className={`pill ${b.depositPaid ? "pill-confirmed" : "pill-pending"}`}>
                                {b.depositPaid ? "CONFIRMED" : "PENDING"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {filtered.length > 8 && (
                  <p style={{ margin: "12px 0 0", fontSize: 14 }}>
                    Showing 8 of {filtered.length} upcoming appointments.
                  </p>
                )}
              </section>

              <section className="panel" id="revenue">
                <div className="panel-head">
                  <div>
                    <h2>Revenue</h2>
                    <p className="panel-sub">Last 6 months · sample figures</p>
                  </div>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                <div className="chart" role="img" aria-label={`Revenue by month: ${REVENUE_MONTHS.map((m) => `${m.month} ${formatPrice(m.value)}`).join(", ")}`}>
                  {REVENUE_MONTHS.map((m) => (
                    <div key={m.month} className="chart-col">
                      <span className="chart-val">{formatPrice(m.value)}</span>
                      <div
                        className={`chart-bar ${m.value === maxRevenue ? "hot" : ""}`}
                        style={{ height: `${Math.max(8, (m.value / maxRevenue) * 120)}px` }}
                      />
                      <span className="chart-month">{m.month}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="dash-stack">
              <section className="panel" id="rebook">
                <div className="panel-head">
                  <h2>Due to rebook</h2>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Client</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {REBOOK_ROWS.map((r) => (
                        <tr key={r.name}>
                          <td>
                            <strong>{r.name}</strong>
                            <br />
                            <span style={{ color: "var(--muted-fg)", fontSize: 12 }}>{r.cycle} · last visit {r.lastVisit}</span>
                          </td>
                          <td>
                            <span className={`pill ${r.status.startsWith("OVERDUE") ? "pill-overdue" : "pill-duesoon"}`}>
                              {r.status}
                            </span>
                          </td>
                          <td>
                            <Link className="btn btn-outline btn-small" href="/#book">Book</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="panel" id="snapshot">
                <div className="panel-head">
                  <h2>Snapshot</h2>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                <dl style={{ margin: 0, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>Revenue</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>{formatPrice(SNAPSHOT.totalRevenue)}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <dt>Expenses</dt>
                    <dd style={{ margin: 0, fontWeight: 700 }}>{formatPrice(SNAPSHOT.totalExpenses)}</dd>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                    <dt>Net profit</dt>
                    <dd style={{ margin: 0, fontWeight: 700, color: "var(--success)" }}>{formatPrice(SNAPSHOT.netProfit)}</dd>
                  </div>
                </dl>
              </section>

              <section className="panel" id="top-services">
                <div className="panel-head">
                  <h2>Top services</h2>
                  <span className="pill pill-sample">SAMPLE DATA</span>
                </div>
                <dl style={{ margin: 0, display: "grid", gap: 10 }}>
                  {TOP_SERVICES.map((t, i) => (
                    <div key={t.name} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <dt>
                        {i + 1}. {t.name}
                      </dt>
                      <dd style={{ margin: 0, fontWeight: 700 }}>{formatPrice(t.revenue)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>

          <section className="panel" id="diary" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <div>
                <h2>Live diary — today</h2>
                <p className="panel-sub">
                  {mounted
                    ? `${todays.length} appointment${todays.length === 1 ? "" : "s"} today, ${todayKey()}. Flag no-shows, mark deposits paid, or cancel — the public booking page sees the same diary.`
                    : "Loading the live diary…"}
                </p>
              </div>
              <Link className="btn btn-primary btn-small" href="/#book">+ New Appointment</Link>
            </div>
            {!mounted ? (
              <p style={{ color: "var(--muted-fg)" }}>Loading…</p>
            ) : todays.length === 0 ? (
              <p style={{ color: "var(--muted-fg)" }}>
                Nothing booked for today yet. Book an appointment from the public page and it will appear here.
              </p>
            ) : (
              todays.map((b) => {
                const svc = serviceById(b.serviceId);
                const stf = staffById(b.staffId);
                const wa = `https://wa.me/${b.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${b.customerName}! Your appointment at Zuri Hair & Beauty is confirmed: ${svc?.name} with ${stf?.name}, ${prettyDate(b.date)} at ${b.time}. See you soon!`)}`;
                return (
                  <div key={b.id} className={`booking-row ${b.status === "no-show" ? "noshow" : ""}`}>
                    <div className="row-top">
                      <div>
                        <h4>
                          {svc?.name ?? b.serviceId} · {b.time} · {b.customerName}
                        </h4>
                        <p className="meta">
                          {stf?.name ?? b.staffId} · {prettyDate(b.date)} · {formatPrice(svc?.priceKes ?? 0)} · Deposit:{" "}
                          {b.depositPaid ? "paid" : "not paid"} · Ref {b.ref}
                        </p>
                      </div>
                      <span className={`tag ${b.status === "no-show" ? "tag-noshow" : "tag-confirmed"}`}>
                        {b.status === "no-show" ? "No-show" : "Confirmed"}
                      </span>
                    </div>
                    <div className="row-actions">
                      <button
                        className="btn btn-outline btn-small"
                        onClick={() => {
                          updateBooking(b.id, { status: b.status === "no-show" ? "confirmed" : "no-show" });
                          refresh();
                        }}
                      >
                        {b.status === "no-show" ? "Undo no-show" : "Flag no-show"}
                      </button>
                      {!b.depositPaid && (
                        <button
                          className="btn btn-outline btn-small"
                          onClick={() => {
                            updateBooking(b.id, { depositPaid: true });
                            refresh();
                          }}
                        >
                          Mark deposit paid
                        </button>
                      )}
                      <a className="btn btn-green btn-small" href={wa} target="_blank" rel="noreferrer">
                        <MessageCircle size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} /> WhatsApp
                      </a>
                      <a className="btn btn-outline btn-small" href={`tel:${b.customerPhone.replace(/\s/g, "")}`}>
                        <Phone size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Call
                      </a>
                      <button
                        className="btn btn-ghost btn-small"
                        onClick={() => {
                          cancelBooking(b.id);
                          refresh();
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          <section className="panel" id="staff-diary" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <div>
                <h2>Diary — double bookings blocked</h2>
                <p className="panel-sub">
                  Pick a day to see every stylist&apos;s diary. Taken slots are already booked — the public page
                  can&apos;t offer them again.
                </p>
              </div>
            </div>
            <div className="cal-head">
              <button className="cal-nav" onClick={() => shiftCalDay(-1)} aria-label="Previous day">‹</button>
              <h3 style={{ fontSize: 18 }}>{prettyDate(calDay)}</h3>
              <button className="cal-nav" onClick={() => shiftCalDay(1)} aria-label="Next day">›</button>
            </div>
            {STAFF.map((st) => {
              const taken = takenSlots(bookings, st.id, calDay);
              const dayBookings = bookings.filter((b) => b.staffId === st.id && b.date === calDay && b.status !== "cancelled");
              return (
                <div key={st.id} style={{ marginBottom: 16 }}>
                  <h4 style={{ margin: "8px 0" }}>{st.name} — {st.role}</h4>
                  <div className="slot-list">
                    {TIME_SLOTS.map((slot) => {
                      const b = dayBookings.find((x) => x.time === slot);
                      const isTaken = taken.has(slot);
                      return (
                        <div key={slot} className={`slot-btn ${isTaken ? "taken" : ""}`} style={{ cursor: "default" }}>
                          <span>{slot}</span>
                          <span className="slot-tag">
                            {b ? `${serviceById(b.serviceId)?.name} — ${b.customerName}` : isTaken ? "Busy (part of a longer booking)" : "Free"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          <div className="dash-grid" style={{ marginTop: 16 }}>
            <section className="panel" id="customers">
              <div className="panel-head">
                <div>
                  <h2>Clients</h2>
                  <p className="panel-sub">From the live demo diary — {customers.length} client{customers.length === 1 ? "" : "s"} so far.</p>
                </div>
              </div>
              {customers.length === 0 ? (
                <p style={{ color: "var(--muted-fg)" }}>No clients yet — bookings made on the public page create client records here.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Client</th>
                        <th>Visits</th>
                        <th className="num">Total spent</th>
                        <th>Last visit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.slice(0, 8).map((c) => (
                        <tr key={c.phone}>
                          <td>
                            <strong>{c.name}</strong>
                            <br />
                            <span style={{ color: "var(--muted-fg)", fontSize: 12 }}>{c.phone}</span>
                          </td>
                          <td>{c.visits}</td>
                          <td className="num">{formatPrice(c.spent)}</td>
                          <td>{prettyDate(c.last)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="panel" id="settings">
              <div className="panel-head">
                <h2>Demo settings</h2>
                <span className="pill pill-sample">SAMPLE</span>
              </div>
              <p style={{ fontSize: 14, color: "var(--muted-fg)", marginTop: 0 }}>
                These switches are part of the demo — they don&apos;t change real salon settings.
              </p>
              <label style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                <input type="checkbox" checked={remindersOn} onChange={(e) => setRemindersOn(e.target.checked)} />
                WhatsApp reminders — send a day-before reminder for every booking
              </label>
              <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input type="checkbox" checked={depositRequired} onChange={(e) => setDepositRequired(e.target.checked)} />
                Deposit required — {formatPrice(1000)} M-Pesa deposit to hold a slot
              </label>
            </section>
          </div>

          <p className="dash-foot">
            Zuri Hair &amp; Beauty admin demo — sample data only. Bookings are stored in this browser (localStorage) and are
            shared with the public booking page and the customer page in the same browser.
          </p>
        </div>
      </div>
    </div>
  );
}
