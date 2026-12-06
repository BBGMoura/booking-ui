import nextConfig from '../next.config';

describe('next config redirects', () => {
  it('permanently redirects the old Room rates route to Floor fees', async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toContainEqual({
      source: '/admin/rates',
      destination: '/admin/floor-fees',
      permanent: true,
    });
  });
});
