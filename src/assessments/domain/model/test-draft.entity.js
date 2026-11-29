export const DRAFT_AREAS = ['artistic', 'social', 'investigative', 'enterprising', 'conventional'];

export class TestDraft {
    constructor({
        id = null, title = '', description = '', instructions = '', durationMinutes = 15, status = 'draft',
        assignedStudentIds = [], resultsGuide = '', questions = []
    } = {}) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.instructions = instructions;
        this.durationMinutes = durationMinutes;
        this.status = status;
        this.assignedStudentIds = assignedStudentIds.map(String);
        this.resultsGuide = resultsGuide;
        this.questions = questions.map(question => ({
            text: question.text ?? '',
            options: (question.options ?? []).map(option => ({ text: option.text ?? '', area: option.area ?? 'social' }))
        }));
    }

    get isDraft() {
        return this.status === 'draft';
    }

    get guide() {
        try {
            return JSON.parse(this.resultsGuide || '[]');
        } catch {
            return [];
        }
    }

    addQuestion() {
        this.questions.push({ text: '', options: [{ text: '', area: 'social' }, { text: '', area: 'artistic' }] });
    }

    removeQuestion(index) {
        this.questions.splice(index, 1);
    }

    addOption(question) {
        if (question.options.length < 6) question.options.push({ text: '', area: 'social' });
    }

    removeOption(question, index) {
        if (question.options.length > 2) question.options.splice(index, 1);
    }

    get isComplete() {
        return this.title.trim() && this.questions.length >= 3 &&
            this.questions.every(question => question.text.trim() && question.options.length >= 2 &&
                question.options.every(option => option.text.trim()));
    }
}
