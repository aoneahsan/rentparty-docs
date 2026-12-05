import React, { type ReactNode } from 'react';
import Head from '@docusaurus/Head';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useDoc, useDocById } from '@docusaurus/plugin-content-docs/client';
import roster from '@site/src/data/ecosystem.json';

const PERSON = 'https://aoneahsan.com/#person';
const ORGANIZATION = 'https://zaions.com/#organization';
const products = roster.products.filter((product) => product.id !== roster.currentProductId);

function breadcrumb(items: readonly { name: string; url: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: item.url })),
  };
}

/**
 * Page-specific data mirrors the visible page: the names and descriptions are the page's own front matter and the
 * addresses carry its language, so the French page describes the French page (2026-12-05; it was English everywhere).
 */
export default function EcosystemSchema({ id }: { id?: string }): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  const { metadata } = useDoc();
  const hubDoc = useDocById('ecosystem/index');
  const home = { name: siteConfig.title, url: useBaseUrl('/', { absolute: true }) };
  const hub = { name: hubDoc.title, url: useBaseUrl('/ecosystem/', { absolute: true }) };
  const here = { name: metadata.title, url: new URL(metadata.permalink, siteConfig.url).href };
  const product = products.find((item) => item.id === id);
  const graph: Record<string, unknown>[] = id === 'about-developer'
    ? [
        { '@context': 'https://schema.org', '@type': 'AboutPage', name: here.name, url: here.url, about: { '@id': PERSON }, publisher: { '@id': ORGANIZATION } },
        breadcrumb([home, here]),
      ]
    : product === undefined
      ? [
          { '@context': 'https://schema.org', '@type': 'ItemList', name: here.name, itemListElement: products.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, url: `${hub.url}${item.id}/` })) },
          breadcrumb([home, hub]),
        ]
      : [
          { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: product.name, url: product.liveUrl, mainEntityOfPage: here.url, applicationCategory: product.category, description: metadata.description, creator: { '@id': ORGANIZATION } },
          breadcrumb([home, hub, { name: product.name, url: here.url }]),
        ];
  return <Head><script type="application/ld+json">{JSON.stringify(graph).replace(/</g, '\\u003c')}</script></Head>;
}
