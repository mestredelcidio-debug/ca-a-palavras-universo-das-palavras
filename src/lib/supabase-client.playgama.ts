/**
 * Playgama-only Supabase stub.
 * The portal build uses Bridge Storage and does not expose account/cloud-auth
 * flows. This prevents the Supabase SDK's browser storage implementation
 * from being bundled into the HTML5 portal package.
 */
const unavailable = async () => ({
  data: null,
  error: new Error('Supabase authentication is unavailable in the Playgama build.'),
});

const queryChain: any = new Proxy({}, {
  get(_target, property) {
    if (property === 'then') return undefined;
    return () => queryChain;
  },
});

const auth: any = new Proxy({}, {
  get(_target, property) {
    if (property === 'onAuthStateChange') {
      return () => ({ data: { subscription: { unsubscribe() {} } } });
    }
    return unavailable;
  },
});

export function createClient() {
  return {
    auth,
    from: () => queryChain,
  } as any;
}
