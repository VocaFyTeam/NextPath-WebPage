import { TestResult } from '../domain/model/test-result.entity.js';
import { extractResources } from '../../shared/infrastructure/base-assembler.js';

const NUMERIC_ID = /^\d{1,12}$/;
const CATALOG_GUID = /^0{8}-0{4}-0{4}-0{4}-(\d{12})$/i;

function toCareerGuid(careerId) {
    const value = String(careerId ?? '');
    return NUMERIC_ID.test(value) ? `00000000-0000-0000-0000-${value.padStart(12, '0')}` : value;
}

function toCatalogCareerId(careerId) {
    const value = String(careerId ?? '');
    const match = CATALOG_GUID.exec(value);
    return match ? String(Number(match[1])) : value;
}

export class TestResultAssembler {
    static toEntityFromResource(resource) {
        return new TestResult({
            ...resource,
            id: String(resource.id),
            testId: String(resource.testId),
            careerMatches: (resource.careerMatches ?? []).map(match => ({
                careerId: toCatalogCareerId(match.careerId),
                compatibility: match.compatibility
            }))
        });
    }

    static toEntitiesFromResponse(response) {
        return extractResources(response, 'test-results').map(resource => this.toEntityFromResource(resource));
    }

    static toResourceFromEntity(entity) {
        const resource = {
            studentId: entity.studentId,
            testId: entity.testId,
            date: entity.date,
            version: entity.version,
            status: entity.status,
            summary: entity.summary,
            scores: entity.profile.toJSON(),
            careerMatches: entity.careerMatches.map(match => ({
                careerId: toCareerGuid(match.careerId),
                compatibility: match.compatibility
            })),
            answers: entity.answers
        };
        if (entity.id) resource.id = entity.id;
        if (entity.assessmentVersionId) resource.assessmentVersionId = entity.assessmentVersionId;
        return resource;
    }
}
