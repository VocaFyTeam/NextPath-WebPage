import { PlatformApi } from './platform-api.js';

const platformApi = new PlatformApi();

export const isProtectedFile = url => typeof url === 'string' && url.startsWith('/api/');

export async function openProtectedFile(url, fileName = '') {
    const response = await platformApi.http.get(url, { responseType: 'blob' });
    const objectUrl = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName || url.split('/').slice(-2, -1)[0] || 'recurso';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
}

export async function openFile(url, fileName = '') {
    if (isProtectedFile(url)) return openProtectedFile(url, fileName);
    window.open(url, '_blank', 'noopener');
}
