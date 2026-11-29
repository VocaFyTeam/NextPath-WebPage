import { assetUrl } from '../../../shared/infrastructure/asset-url.js';


export class User {

    /**
     * @param {Object} params
     * @param {?string} [params.id=null] - Identifier used by the rest of the app. With the Platform API it is the
     *   profile id (studentId / psychologistId), which is the id the other contexts reference.
     * @param {?string} [params.userId=null] - IAM user id (Platform API only).
     */
    constructor({
        id = null, userId = null, firstName = '', lastName = '', email = '', role = 'student', avatarUrl = ''
    } = {}) {
        this.id = id;
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.role = role;
        this.avatarUrl = assetUrl(avatarUrl || User.defaultAvatarFor(role));
    }

    get fullName() {
        return `${this.firstName} ${this.lastName}`.trim() || this.email;
    }

    get name() {
        return this.fullName;
    }

    get isStudent() {
        return this.role === 'student';
    }

    get isPsychologist() {
        return this.role === 'psychologist';
    }


    static defaultAvatarFor(role) {
        return role === 'psychologist' ? '/images/avatars/psychologist.svg' : '/images/avatars/student.svg';
    }
}
