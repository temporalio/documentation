const { describe, it } = require('node:test');
const assert = require('node:assert');

const { buildSidebarIndex } = require('./index');

describe('buildSidebarIndex', () => {
  const docs = [
    { id: 'develop/python/index', title: 'Python SDK developer guide', description: 'Build with Python.', permalink: '/develop/python' },
    { id: 'develop/python/basics', title: 'Workflow basics - Python SDK', description: 'Define a Workflow.', permalink: '/develop/python/basics' },
    { id: 'develop/python/hidden', title: 'Hidden', permalink: '/develop/python/hidden' },
    { id: 'workflows', title: 'Temporal Workflow', permalink: '/workflows/' },
  ];
  const sidebarsProp = {
    documentation: [
      {
        type: 'category',
        label: 'Python SDK',
        href: '/develop/python',
        items: [
          { type: 'link', label: 'Basics', href: '/develop/python/basics', docId: 'develop/python/basics' },
          { type: 'link', label: 'Hidden', href: '/develop/python/hidden', docId: 'develop/python/hidden', unlisted: true },
          { type: 'link', label: 'API reference', href: 'https://python.temporal.io' },
          { type: 'html', value: '<hr/>' },
          { type: 'category', label: 'Extras', description: 'Extra pages.', items: [] },
        ],
      },
      { type: 'link', label: 'Workflows', href: '/workflows/', docId: 'workflows' },
      { type: 'link', label: 'Changelog', href: '/changelog' },
    ],
  };

  it('keeps titles, descriptions, and structure, and drops unlisted and html items', () => {
    assert.deepStrictEqual(buildSidebarIndex(sidebarsProp, docs), {
      sidebars: {
        documentation: [
          {
            type: 'section',
            title: 'Python SDK',
            path: '/develop/python',
            description: 'Build with Python.',
            items: [
              { type: 'page', title: 'Workflow basics - Python SDK', path: '/develop/python/basics', description: 'Define a Workflow.' },
              { type: 'link', title: 'API reference', url: 'https://python.temporal.io' },
              { type: 'section', title: 'Extras', description: 'Extra pages.', items: [] },
            ],
          },
          { type: 'page', title: 'Temporal Workflow', path: '/workflows' },
          { type: 'page', title: 'Changelog', path: '/changelog' },
        ],
      },
    });
  });
});
