import {
  CONTACT_ENDPOINT,
  CONTACT_MESSAGES,
  HONEYPOT_FIELD,
  TURNSTILE_SCRIPT_URL,
  type ContactResponse,
} from '../data/contact';

type FieldName = 'name' | 'email' | 'message';
const FIELDS: readonly FieldName[] = ['name', 'email', 'message'];

/** Must match the end of the timeline in docs/ui/contact-send-animation.md. */
const SEND_ANIMATION_MS = 1080;

// Deliberately permissive: the Worker is the authority, this only catches typos.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let challenge: Promise<NonNullable<Window['turnstile']>> | undefined;
const initialized = new WeakSet<HTMLFormElement>();

function loadChallenge() {
  return (challenge ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${TURNSTILE_SCRIPT_URL}?render=explicit`;
    script.async = true;
    script.addEventListener('load', () => {
      const api = window.turnstile;
      if (api) api.ready(() => resolve(api));
      else reject();
    });
    script.addEventListener('error', reject);
    document.head.append(script);
  }));
}

export function initContactForm(form: HTMLFormElement) {
  const wrap = form.closest<HTMLElement>('[data-send="wrap"]');
  const widget = form.querySelector<HTMLElement>('.cf-turnstile');
  if (!wrap || !widget || initialized.has(form)) return;
  initialized.add(form);

  let challengeRequested = false;
  let challengeUnavailable = false;
  let widgetId: string | undefined;

  const loadTurnstile = async () => {
    if (challengeRequested) return;
    challengeRequested = true;
    try {
      const api = await loadChallenge();
      widgetId = api.render(widget, {
        sitekey: widget.dataset.sitekey!,
        appearance: 'interaction-only',
      });
    } catch {
      challengeUnavailable = true;
    }
  };

  form.addEventListener('focusin', loadTurnstile);
  form.addEventListener('input', loadTurnstile);
  form.addEventListener('submit', loadTurnstile);

  const sheet = form.querySelector<HTMLElement>('[data-fold="sheet"]');
  const formError = form.querySelector<HTMLElement>('[data-form-error]');
  const submit = form.querySelector<HTMLButtonElement>('[data-form-submit]');
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]');
  const holding = wrap.querySelector<HTMLElement>('[data-send-holding]');
  const card = wrap.querySelector<HTMLElement>('[data-sent-card]');
  const sendAgain = wrap.querySelector<HTMLButtonElement>('[data-send-again]');

  const control = (field: string) =>
    form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement | null;

  const setFieldError = (field: FieldName, message?: string) => {
    const input = control(field);
    const id = input?.getAttribute('aria-describedby');
    const error = id ? form.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null;
    if (!input || !error) return;
    error.textContent = message ?? '';
    error.hidden = !message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const clearErrors = () => {
    FIELDS.forEach((field) => setFieldError(field));
    if (formError) {
      formError.hidden = true;
      formError.textContent = '';
    }
  };

  const validate = () => {
    const invalid: FieldName[] = [];

    FIELDS.forEach((field) => {
      const value = control(field)?.value.trim() ?? '';
      if (!value) {
        setFieldError(field, CONTACT_MESSAGES[field]);
        invalid.push(field);
      } else if (field === 'email' && !EMAIL_PATTERN.test(value)) {
        setFieldError(field, CONTACT_MESSAGES.email);
        invalid.push(field);
      }
    });

    return invalid;
  };

  /*
   * `aria-disabled`, not `disabled`, for the idle button: disabling the focused element
   * drops focus to <body>, which strands anyone submitting from the keyboard. Once the
   * fold starts, the controls really are disabled — see setControlsDisabled.
   */
  let pending = false;

  const setPending = (value: boolean) => {
    pending = value;
    submit?.setAttribute('aria-disabled', String(value));
    if (submitLabel) submitLabel.textContent = value ? 'Sending' : 'Send';
  };

  /** Nobody should be able to type into a form that is folding itself up. */
  const setControlsDisabled = (value: boolean) => {
    FIELDS.forEach((field) => {
      const input = control(field);
      if (input) input.disabled = value;
    });
    if (submit) submit.disabled = value;
  };

  /** Gives a late-loading challenge a moment to produce its token. */
  const waitForToken = async (budgetMs = 5000) => {
    const deadline = Date.now() + budgetMs;
    let token = control('cf-turnstile-response')?.value ?? '';

    while (!token && !challengeUnavailable && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      token = control('cf-turnstile-response')?.value ?? '';
    }

    return token;
  };

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setPhase = (phase: 'idle' | 'sending' | 'sent') => wrap.setAttribute('data-phase', phase);

  /*
   * The packet has to fly to wherever the button actually is, which depends on the
   * layout at this moment, so the distance is measured rather than assumed. Reserving
   * the wrapper's height stops the page jumping as the form leaves the flow.
   */
  const measureFlight = () => {
    if (!sheet || !submit) return;
    const wrapBox = wrap.getBoundingClientRect();
    const sheetBox = sheet.getBoundingClientRect();
    const buttonBox = submit.getBoundingClientRect();

    wrap.style.minHeight = `${wrapBox.height}px`;
    wrap.style.setProperty(
      '--dx',
      `${buttonBox.left + buttonBox.width / 2 - (sheetBox.left + sheetBox.width / 2)}px`,
    );
    wrap.style.setProperty(
      '--dy',
      `${buttonBox.top + buttonBox.height / 2 - (sheetBox.top + sheetBox.height / 2)}px`,
    );
  };

  const showSent = () => {
    if (holding) holding.hidden = true;
    wrap.style.minHeight = '';
    setPhase('sent');
    card?.focus();
  };

  const restoreIdle = () => {
    if (holding) holding.hidden = true;
    wrap.style.minHeight = '';
    setPhase('idle');
    setControlsDisabled(false);
  };

  const fail = (message: string) => {
    if (!formError) return;
    formError.hidden = false;
    formError.textContent = message;
    formError.focus();
  };

  sendAgain?.addEventListener('click', () => {
    FIELDS.forEach((field) => {
      const input = control(field);
      if (input) input.value = '';
    });
    clearErrors();
    restoreIdle();
    if (widgetId !== undefined) window.turnstile?.reset(widgetId);
    control('name')?.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending) return;
    clearErrors();

    const invalid = validate();
    if (invalid.length > 0) {
      control(invalid[0])?.focus();
      return;
    }

    setPending(true);

    // Before the animation, not during: the sequence should never start on a
    // submission that cannot be sent.
    const token = await waitForToken();

    const payload: Record<string, string> = {
      name: control('name')?.value ?? '',
      email: control('email')?.value ?? '',
      message: control('message')?.value ?? '',
      [HONEYPOT_FIELD]: control(HONEYPOT_FIELD)?.value ?? '',
      token,
    };

    const animated = !prefersReducedMotion();
    const startedAt = Date.now();
    let holdTimer: number | undefined;

    setControlsDisabled(true);

    if (animated) {
      measureFlight();
      setPhase('sending');
      // If the request outlives the flight, say so rather than showing nothing.
      holdTimer = window.setTimeout(() => {
        if (holding) holding.hidden = false;
      }, SEND_ANIMATION_MS);
    }

    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => null)) as ContactResponse | null;

      if (response.ok && result?.ok) {
        window.clearTimeout(holdTimer);
        const remaining = SEND_ANIMATION_MS - (Date.now() - startedAt);
        if (animated && remaining > 0) await delay(remaining);
        showSent();
        return;
      }

      window.clearTimeout(holdTimer);
      restoreIdle();

      // Field values are never cleared: a failed send must not cost the visitor their text.
      const entries =
        result && !result.ok && result.fields
          ? (Object.entries(result.fields) as [FieldName, string][])
          : [];

      entries.forEach(([field, message]) => setFieldError(field, message));

      if (entries.length > 0) {
        // The field messages say everything; a banner on top would contradict them.
        control(entries[0]![0])?.focus();
      } else {
        fail(
          result && !result.ok && result.error === 'challenge'
            ? CONTACT_MESSAGES.challenge
            : CONTACT_MESSAGES.failed,
        );
      }
    } catch {
      window.clearTimeout(holdTimer);
      restoreIdle();
      fail(CONTACT_MESSAGES.failed);
    } finally {
      setPending(false);
      if (widgetId !== undefined) window.turnstile?.reset(widgetId);
    }
  });
}
