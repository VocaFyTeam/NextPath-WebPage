import { assetUrl } from '../../../shared/infrastructure/asset-url.js';

/**
 * Public profile of a psychologist in the student's "Buscar psicólogo" directory.
 *
 * @class PsychologistProfile
 */
export class PsychologistProfile {
    constructor({
        id = null, userId = null, firstName = '', lastName = '', fullName = '', professionalLicense = '',
        specialty = '', description = '', availabilityNote = '', maxStudents = 0, activeStudents = 0,
        availableSlots = 0, isAcceptingRequests = false, isAvailable = false
    } = {}) {
        this.id = id;
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.fullName = fullName || `${firstName} ${lastName}`.trim();
        this.professionalLicense = professionalLicense;
        this.specialty = specialty;
        this.description = description;
        this.availabilityNote = availabilityNote;
        this.maxStudents = maxStudents;
        this.activeStudents = activeStudents;
        this.availableSlots = availableSlots;
        this.isAcceptingRequests = isAcceptingRequests;
        this.isAvailable = isAvailable;
        this.avatarUrl = assetUrl('/images/avatars/psychologist.svg');
    }

    /** @returns {string} Name to show (falls back to the specialty when the psychologist has no name yet). */
    get displayName() {
        return this.fullName || this.specialty;
    }
}
