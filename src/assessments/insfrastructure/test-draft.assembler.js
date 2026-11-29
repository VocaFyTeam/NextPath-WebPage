import { TestDraft } from '../domain/model/test-draft.entity.js';

export class TestDraftAssembler {
    static toEntity(test, questions = []) {
        return new TestDraft({
            ...test,
            id: String(test.id),
            questions: [...questions].sort((a, b) => a.order - b.order)
                .map(question => ({ text: question.text, options: question.options }))
        });
    }

    static toEntityFromResponse(response) {
        return this.toEntity(response.data.test, response.data.questions);
    }

    static toResource(entity) {
        return {
            title: entity.title.trim(),
            description: entity.description.trim(),
            instructions: entity.instructions.trim(),
            durationMinutes: Number(entity.durationMinutes) || 15,
            resultsGuide: entity.resultsGuide,
            questions: entity.questions.map(question => ({
                text: question.text.trim(),
                options: question.options.map(option => ({ text: option.text.trim(), area: option.area }))
            }))
        };
    }
}
