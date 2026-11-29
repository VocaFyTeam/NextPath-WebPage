const AiTestBuilder = () => import('./view/ai-test-builder.vue');

export const psychologistTestBuilderRoutes = [
    { path: 'ai-tests', name: 'ai-test-builder', component: AiTestBuilder, meta: { title: 'nav.aiTests', section: 'ai-tests' } }
];
