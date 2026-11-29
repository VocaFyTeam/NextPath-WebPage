/** Same rule as the Platform API (PasswordPolicy): 12-72 characters with at least a letter and a number. */
const PLATFORM_PASSWORD_RULE = /^(?=.*\p{L})(?=.*\d).{12,72}$/u;

export class SignUpCommand {

    constructor({
        firstName, lastName, email, password, role,
        schoolOrUniversity, currentCycle, professionalLicense, specialty
    }) {
        this.firstName = (firstName ?? '').trim();
        this.lastName = (lastName ?? '').trim();
        this.email = (email ?? '').trim().toLowerCase();
        this.password = password ?? '';
        this.role = role || 'student';
        this.schoolOrUniversity = (schoolOrUniversity ?? '').trim();
        this.currentCycle = (currentCycle ?? '').trim();
        this.professionalLicense = (professionalLicense ?? '').trim();
        this.specialty = (specialty ?? '').trim();
    }

    isValid() {
        return Boolean(this.firstName && this.lastName && this.email && this.password.length >= 6 && this.role);
    }

    /** @returns {boolean} Profile data required by the Platform API for the chosen role. */
    hasProfileData() {
        return this.role === 'psychologist'
            ? Boolean(this.professionalLicense && this.specialty)
            : Boolean(this.schoolOrUniversity && this.currentCycle);
    }

    /** @returns {boolean} Whether the password satisfies the Platform API policy. */
    meetsPlatformPasswordPolicy() {
        return PLATFORM_PASSWORD_RULE.test(this.password);
    }
}
