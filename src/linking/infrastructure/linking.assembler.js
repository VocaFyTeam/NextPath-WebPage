import { PsychologistProfile } from '../domain/model/psychologist-profile.entity.js';
import { LinkRequest } from '../domain/model/link-request.entity.js';
import { Assignment } from '../domain/model/assignment.entity.js';
import { PsychologistCapacity } from '../domain/model/psychologist-capacity.entity.js';

const asArray = response => (Array.isArray(response?.data) ? response.data : []);

/**
 * Maps the linking resources of the Platform API into domain entities.
 *
 * @class LinkingAssembler
 */
export class LinkingAssembler {
    static toProfileFromResource(resource) {
        return new PsychologistProfile({ ...resource, id: String(resource.id), userId: String(resource.userId) });
    }

    static toProfilesFromResponse(response) {
        return asArray(response).map(resource => this.toProfileFromResource(resource));
    }

    static toRequestFromResource(resource) {
        return new LinkRequest({
            ...resource, id: String(resource.id), studentId: String(resource.studentId),
            psychologistId: String(resource.psychologistId)
        });
    }

    static toRequestsFromResponse(response) {
        return asArray(response).map(resource => this.toRequestFromResource(resource));
    }

    static toAssignmentFromResource(resource) {
        return new Assignment({
            ...resource, id: String(resource.id), studentId: String(resource.studentId),
            psychologistId: String(resource.psychologistId)
        });
    }

    static toAssignmentsFromResponse(response) {
        return asArray(response).map(resource => this.toAssignmentFromResource(resource));
    }

    static toCapacityFromResource(resource) {
        return new PsychologistCapacity({ ...resource, psychologistId: String(resource.psychologistId) });
    }
}
