/**
 * @param {?string} value - ISO date-time from the API.
 * @param {string} locale - Current i18n locale.
 * @returns {string} Localized short date ("28 nov 2026"), or '' when empty.
 */
export function formatDate(value, locale) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
        .format(date);
}
