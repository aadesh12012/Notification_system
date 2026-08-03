/**
 * Lightweight form validation helpers. Each validator returns an error
 * message string, or `undefined` when the value is valid — this shape
 * plugs directly into the `errors` state object used by form components.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{10,15}$/;

export function required(value, fieldLabel = 'This field') {
  if (value === undefined || value === null || String(value).trim() === '') {
    return `${fieldLabel} is required.`;
  }
  return undefined;
}

export function validEmail(value) {
  if (!value) return undefined;
  return EMAIL_RE.test(value) ? undefined : 'Enter a valid email address.';
}

export function validPhone(value) {
  if (!value) return undefined;
  return PHONE_RE.test(value) ? undefined : 'Enter a valid phone number (10-15 digits).';
}

export function positiveNumber(value, fieldLabel = 'Value') {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return `${fieldLabel} must be a positive number.`;
  return undefined;
}

/**
 * Runs a map of { field: [validator, ...] } against a values object and
 * returns a { field: errorMessage } object containing only the fields
 * that failed validation.
 */
export function validateForm(values, rules) {
  const errors = {};
  for (const [field, validators] of Object.entries(rules)) {
    for (const validate of validators) {
      const message = validate(values[field]);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  }
  return errors;
}
