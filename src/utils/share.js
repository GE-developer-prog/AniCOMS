/** Share a URL to social apps, or copy the link. No share card. */
export async function shareUrl({ title, text, url }) {
  const link = url || window.location.href;
  if (navigator.share) {
    await navigator.share({ title, text, url: link });
    return 'shared';
  }
  await navigator.clipboard.writeText(link);
  return 'copied';
}
