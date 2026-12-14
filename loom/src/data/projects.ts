import { portfolioItems, type PortfolioItem } from './portfolio-data';

/** Only work the client has agreed can be shown. */
export const PUBLIC: PortfolioItem[] = portfolioItems.filter((p) => p.client.publiclyUsable);

export function findProject(id: string): PortfolioItem | undefined {
  return PUBLIC.find((p) => p.id === id);
}

/** "Client: what happened" -> the two halves. */
export function splitTitle(title: string): [string, string] {
  const i = title.indexOf(':');
  return i > 0 ? [title.slice(0, i).trim(), title.slice(i + 1).trim()] : [title, ''];
}

export type { PortfolioItem };
