/**
 * Capacity indicator of the psychologist panel ("8 de 10 estudiantes").
 *
 * @class PsychologistCapacity
 */
export class PsychologistCapacity {
    static MIN = 1;
    static MAX = 50;

    constructor({
        psychologistId = null, maxStudents = 10, activeStudents = 0, availableSlots = 0, pendingRequests = 0,
        isAcceptingRequests = true, isAvailable = true
    } = {}) {
        this.psychologistId = psychologistId;
        this.maxStudents = maxStudents;
        this.activeStudents = activeStudents;
        this.availableSlots = availableSlots;
        this.pendingRequests = pendingRequests;
        this.isAcceptingRequests = isAcceptingRequests;
        this.isAvailable = isAvailable;
    }

    get isFull() {
        return this.activeStudents >= this.maxStudents;
    }

    /** @returns {number} 0-100 for the progress bar. */
    get usagePercent() {
        return this.maxStudents ? Math.min(100, Math.round((this.activeStudents / this.maxStudents) * 100)) : 0;
    }
}
