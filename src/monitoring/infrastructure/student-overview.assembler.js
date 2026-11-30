import { StudentOverview } from '../domain/model/student-overview.entity.js';
import { extractResources } from '../../shared/infrastructure/base-assembler.js';
import { TestResultAssembler } from '../../assessments/insfrastructure/test-result.assembler.js';
import { isPlatformAuth } from '../../shared/infrastructure/platform-config.js';

export class StudentOverviewAssembler {
    static toEntitiesFromResponses({ profiles, students, results, tasks, favorites }, totalTests,
                                   { linksDriveList = isPlatformAuth } = {}) {
        const users = new Map(extractResources(students, 'users').map(user => [String(user.profileId ?? user.id), user]));
        const profilesByStudent = new Map(extractResources(profiles, 'student-profiles')
            .map(profile => [String(profile.studentId), profile]));
        const allResults = TestResultAssembler.toEntitiesFromResponse(results);
        const allTasks = extractResources(tasks, 'tasks');
        const allFavorites = extractResources(favorites, 'favorites');

        const studentIds = linksDriveList
            ? [...users.keys()]
            : [...profilesByStudent.keys()].filter(studentId => users.has(studentId));

        return studentIds.map(studentId => {
            const user = users.get(studentId);
            const profile = profilesByStudent.get(studentId) ?? {};
            const studentTasks = allTasks.filter(task => String(task.studentId) === studentId);
            return new StudentOverview({
                studentId,
                profileId: profile.id != null ? String(profile.id) : null,
                firstName: user.firstName,
                lastName: user.lastName,
                avatarUrl: user.avatarUrl,
                groupId: profile.groupId ? String(profile.groupId) : null,
                flags: profile.flags ?? [],
                observation: profile.observation ?? '',
                lastActivityDate: profile.lastActivityDate ?? '',
                results: allResults.filter(result => String(result.studentId) === studentId),
                totalTests,
                completedTasks: studentTasks.filter(task => task.status === 'completed').length,
                totalTasks: studentTasks.length,
                favoriteCareerIds: allFavorites
                    .filter(favorite => String(favorite.studentId) === studentId)
                    .map(favorite => String(favorite.careerId))
            });
        });
    }
}
