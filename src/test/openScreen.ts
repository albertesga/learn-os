import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/** Goes to a section of the rail and, if given, to one of its tabs, like the user would. */
export async function openScreen(section: string, tab?: string) {
  const rail = await screen.findByRole('navigation', { name: 'Principal' });
  await userEvent.click(within(rail).getByRole('button', { name: section }));
  if (!tab) return;
  await userEvent.click(within(await screen.findByRole('tablist', { name: section })).getByRole('tab', { name: new RegExp(`^${tab}`) }));
}
