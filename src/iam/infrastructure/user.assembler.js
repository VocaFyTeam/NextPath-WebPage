import { User } from '../domain/model/user.entity.js';
import { extractResources } from '../../shared/infrastructure/base-assembler.js';


export class UserAssembler {

    static toEntityFromResource(resource) {
        // eslint-disable-next-line no-unused-vars
        const { password, token, ...safe } = resource;
        return new User({ ...safe });
    }

    static toEntitiesFromResponse(response) {
        return extractResources(response, 'users').map(resource => this.toEntityFromResource(resource));
    }

    static toResourceFromSignUpCommand(command) {
        const prefix = command.role === 'psychologist' ? 'psy' : 'std';
        return {
            id: `${prefix}-${Date.now()}`,
            firstName: command.firstName,
            lastName: command.lastName,
            email: command.email,
            password: command.password,
            role: command.role,
            avatarUrl: User.defaultAvatarFor(command.role)
        };
    }

    // ----- Platform API -----

    /**
     * AuthenticatedUserResource { id, email, role, profileId, token, firstName, lastName } -> User.
     * The app-wide id is the profile id (studentId / psychologistId); the IAM user id is kept in userId.
     */
    static toEntityFromAuthenticatedResource(resource) {
        return new User({
            id: resource.profileId,
            userId: resource.id,
            firstName: resource.firstName ?? '',
            lastName: resource.lastName ?? '',
            email: resource.email,
            role: (resource.role ?? 'student').toLowerCase()
        });
    }

    /** SignUpCommand -> SignUpResource of the Platform API. */
    static toPlatformSignUpResource(command) {
        const isPsychologist = command.role === 'psychologist';
        return {
            email: command.email,
            password: command.password,
            role: command.role,
            firstName: command.firstName,
            lastName: command.lastName,
            schoolOrUniversity: isPsychologist ? null : command.schoolOrUniversity,
            currentCycle: isPsychologist ? null : command.currentCycle,
            linkedPsychologistCode: null,
            professionalLicense: isPsychologist ? command.professionalLicense : null,
            specialty: isPsychologist ? command.specialty : null
        };
    }
}
