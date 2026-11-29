import { assetPath, assetUrl } from '../../../shared/infrastructure/asset-url.js';


export class VocationalResource {

    constructor({
                    id = null, title = '', category = '', description = '', coverUrl = '', fileUrl = '', updatedAt = '', psychologistId = null,
                    fileName = null, contentType = null, fileSizeBytes = null
                } = {}) {
        this.id = id;
        this.title = title;
        this.category = category;
        this.description = description;
        this.coverUrl = assetUrl(coverUrl);
        this.fileUrl = assetUrl(fileUrl);
        this.updatedAt = updatedAt;
        this.psychologistId = psychologistId;
        this.fileName = fileName;
        this.contentType = contentType;
        this.fileSizeBytes = fileSizeBytes;
    }

    static get categories() {
        return ['Guía', 'Lectura recomendada', 'Ficha de trabajo', 'Presentación', 'Video', 'Otro'];
    }

    static get acceptedFiles() {
        return '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.txt,.csv,.png,.jpg,.jpeg,.mp3,.mp4';
    }

    static get maxFileBytes() {
        return 10 * 1024 * 1024;
    }

    isOwnedBy(psychologistId) {
        return String(this.psychologistId) === String(psychologistId);
    }

    get formattedSize() {
        if (!this.fileSizeBytes) return '';
        return this.fileSizeBytes >= 1024 * 1024
            ? `${(this.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(this.fileSizeBytes / 1024))} KB`;
    }

    get formattedUpdatedAt() {
        if (!this.updatedAt) return '';
        const [year, month, day] = this.updatedAt.split('-');
        return `${day}/${month}/${year}`;
    }


    matches(query) {
        const normalize = text => (text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const haystack = normalize(`${this.title} ${this.category} ${this.description}`);
        return normalize(query).split(/\s+/).every(word => haystack.includes(word));
    }

    toAttachment() {
        // Stored without the base path so it works both locally and in GitHub Pages.
        return { resourceId: this.id, title: this.title, fileName: this.fileName, coverUrl: assetPath(this.coverUrl), fileUrl: assetPath(this.fileUrl) };
    }
}
