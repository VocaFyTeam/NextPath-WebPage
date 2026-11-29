const FindPsychologist = () => import('./views/find-psychologist.vue');
const ReceivedRequests = () => import('./views/received-requests.vue');

/** Student: "Buscar psicólogo" (directory, request status and history). */
export const studentLinkingRoutes = [
    { path: 'psychologists', name: 'find-psychologist', component: FindPsychologist, meta: { title: 'nav.findPsychologist', section: 'psychologists' } }
];

/** Psychologist: "Solicitudes recibidas" (requests, capacity and linked students). */
export const psychologistLinkingRoutes = [
    { path: 'requests', name: 'received-requests', component: ReceivedRequests, meta: { title: 'nav.receivedRequests', section: 'requests' } }
];
