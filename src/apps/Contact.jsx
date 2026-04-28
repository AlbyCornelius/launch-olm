import React from "react";
import { Em, Reveal, getSubmissionContext } from "../legacy/primitives.jsx";
import { Page, PageHead } from "../legacy/page_shell.jsx";

export default function ContactPage({ routePath = "/pages/contact.html" }) {
    const { useState } = React;
    return (
      <Page routePath={routePath} title="Contact — OLM">
        <PageHead
          eyebrow="06 / Contact"
          title={<>Talk to the <Em>operator</Em>.</>}
          lead="Every inbound is read by a real person on the campaign desk. We respond within 48 hours."
        />

        <section className="band">
          <div className="container">
            <div className="contact-grid">
              <Reveal className="contact-col">
                <div className="addr-row">
                  <div className="addr-cell">
                    <div className="sub-eyebrow">Headquarters</div>
                    <h3 className="addr-h">Rome</h3>
                    <address className="addr">
                      Orbital Launch Means S.r.l.<br/>
                      48 Via Antonio Gramsci<br/>
                      00197 Rome, Italy
                    </address>
                  </div>
                  <div className="addr-cell">
                    <div className="sub-eyebrow">Operations</div>
                    <h3 className="addr-h">Sardinia</h3>
                    <address className="addr">
                      OLM Operations<br/>
                      Elmas - Cagliari<br/>
                      09067, Sardinia, ITALY
                    </address>
                  </div>
                </div>

                <div className="sub-eyebrow" style={{ marginTop: 48 }}>Direct lines</div>
                <ul className="direct-lines" style={{ marginTop: 32 }}>
                  <li><span>Campaign desk</span><a href="mailto:contact@launch-olm.com">contact@launch-olm.com</a></li>
                  <li><span>Press</span><a href="mailto:communication@launch-olm.com">communication@launch-olm.com</a></li>
                  <li><span>Careers</span><a href="mailto:careers@launch-olm.com?subject=Open%20application%20%E2%80%94%20OLM">careers@launch-olm.com</a></li>
                </ul>

                {/* Registrations — legal/procurement identifiers. Kept
                    as a two-column definition list so each code sits
                    flush with its label, matching the direct-lines row
                    treatment. */}
                <div className="sub-eyebrow" style={{ marginTop: 72 }}>Registrations</div>
                <ul className="direct-lines" style={{ marginTop: 56 }}>
                  <li><span>VAT · P.IVA</span><span>IT 15728921004</span></li>
                  <li><span>ESA supplier</span><span>6000047392</span></li>
                </ul>
              </Reveal>

              <Reveal className="contact-col">
                <div className="sub-eyebrow">Send a note</div>
                <ContactForm/>
              </Reveal>
            </div>
          </div>
        </section>
      </Page>
    );
  }

  function ContactForm() {
    const { useState } = React;
    // Free-text floor — the campaign desk routes notes faster when there's
    // enough context. 100 characters is roughly two short sentences; below
    // that, we'd rather the sender pause and add detail than send a
    // one-line "interested" with nothing for us to act on.
    const MSG_MIN = 100;
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({ name: "", email: "", org: "", msg: "" });
    const set = k => e => setForm({ ...form, [k]: e.target.value });
    const msgLen = form.msg.trim().length;
    const submit = (e) => {
      e.preventDefault();
      setError("");
      if (msgLen < MSG_MIN) {
        setError(`Please add a bit more context — at least ${MSG_MIN} characters so we can route your note properly.`);
        return;
      }
      try {
        const key = "olm.contact";
        const existing = JSON.parse(localStorage.getItem(key) || "[]");
        existing.push({
          ...form,
          at: new Date().toISOString(),
          context: getSubmissionContext("contact-page"),
          consent: { reply: true, marketing: false },
        });
        localStorage.setItem(key, JSON.stringify(existing));
      } catch(_) {}
      setSent(true);
    };
    if (sent) {
      return (
        <div className="form-ok">
          <div className="form-ok-mark" aria-hidden="true">✓</div>
          <h4>Received.</h4>
          <p>Thanks — we'll reply within two working days. If your note is time-critical, email contact@launch-olm.com directly.</p>
        </div>
      );
    }
    return (
      <form className="cform" onSubmit={submit} noValidate>
        <label className="field">
          <span>Your name</span>
          <input required value={form.name} onChange={set("name")} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required value={form.email} onChange={set("email")} />
        </label>
        <label className="field">
          <span>Organisation</span>
          <input value={form.org} onChange={set("org")} placeholder="Optional" />
        </label>
        <label className="field">
          <span>What you're working on</span>
          <textarea rows="6" required minLength={MSG_MIN}
            value={form.msg} onChange={set("msg")}
            placeholder="A short paragraph is fine. Specifics help us route the note faster." />
          {/* Soft counter — guidance until the floor is met, then a quiet
              "ready" affordance. The visible cue keeps the floor from
              feeling like an arbitrary wall. */}
          <div className={"field-counter" + (msgLen >= MSG_MIN ? " is-ok" : "")} aria-live="polite">
            {msgLen < MSG_MIN
              ? `${MSG_MIN - msgLen} more character${(MSG_MIN - msgLen) === 1 ? "" : "s"} to go.`
              : `${msgLen} characters — ready to send.`}
          </div>
        </label>
        {error && <div className="partner-error" role="alert">{error}</div>}
        <button type="submit" className="btn btn-primary" disabled={msgLen < MSG_MIN}>Send</button>
        <div className="form-hint">
          Contact submissions stay with the campaign desk. Not forwarded to third parties.
        </div>
      </form>
    );
  }
