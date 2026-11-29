/**
 * Support request ("solicitud de acompañamiento") from a student to a psychologist.
 * A pending request is NOT an active link.
 *
 * @class LinkRequest
 */
export class LinkRequest {
    static PENDING = 'PENDING';
    static ACCEPTED = 'ACCEPTED';
    static REJECTED = 'REJECTED';
    static CANCELLED = 'CANCELLED';

    constructor({
        id = null, studentId = null, psychologistId = null, status = LinkRequest.PENDING, message = '',
        requestedAt = '', respondedAt = null, student = {}, psychologist = {}
    } = {}) {
        this.id = id;
        this.studentId = studentId;
        this.psychologistId = psychologistId;
        this.status = status;
        this.message = message ?? '';
        this.requestedAt = requestedAt;
        this.respondedAt = respondedAt;
        this.student = {
            id: student.id ?? studentId, fullName: student.fullName || student.email || '', email: student.email ?? '',
            schoolOrUniversity: student.schoolOrUniversity ?? '', currentCycle: student.currentCycle ?? ''
        };
        this.psychologist = {
            id: psychologist.id ?? psychologistId, fullName: psychologist.fullName || psychologist.specialty || '',
            specialty: psychologist.specialty ?? '', availabilityNote: psychologist.availabilityNote ?? ''
        };
    }

    get isPending() {
        return this.status === LinkRequest.PENDING;
    }

    get isRejected() {
        return this.status === LinkRequest.REJECTED;
    }

    /** @returns {string} i18n key of the status. */
    get statusKey() {
        return `linking.requestStatus.${this.status.toLowerCase()}`;
    }
}
