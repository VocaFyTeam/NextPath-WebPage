/**
 * Accepted link between a psychologist and a student. ACTIVE enables messages and sessions.
 *
 * @class Assignment
 */
export class Assignment {
    static ACTIVE = 'ACTIVE';
    static ENDED = 'ENDED';

    constructor({
        id = null, studentId = null, psychologistId = null, originRequestId = null, status = Assignment.ACTIVE,
        startedAt = '', endedAt = null, endedBy = null, endReason = '', student = {}, psychologist = {}
    } = {}) {
        this.id = id;
        this.studentId = studentId;
        this.psychologistId = psychologistId;
        this.originRequestId = originRequestId;
        this.status = status;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.endedBy = endedBy;
        this.endReason = endReason ?? '';
        this.student = {
            id: student.id ?? studentId, fullName: student.fullName || student.email || '', email: student.email ?? '',
            schoolOrUniversity: student.schoolOrUniversity ?? '', currentCycle: student.currentCycle ?? ''
        };
        this.psychologist = {
            id: psychologist.id ?? psychologistId, fullName: psychologist.fullName || psychologist.specialty || '',
            specialty: psychologist.specialty ?? '', availabilityNote: psychologist.availabilityNote ?? ''
        };
    }

    get isActive() {
        return this.status === Assignment.ACTIVE;
    }
}
