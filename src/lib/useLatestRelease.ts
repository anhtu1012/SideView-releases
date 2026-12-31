import { useEffect, useState } from 'react';
import { findLatest, type ReleaseState } from './release.ts';

/** A tab left open longer than this asks again when the visitor returns to it. */
const RECHECK_AFTER = 10 * 60 * 1000;

export function useLatestRelease(): ReleaseState {
  const [state, setState] = useState<ReleaseState>({ status: 'checking' });
  useEffect(() => {
    let gone = false;
    let checkedAt = 0;
    const check = async () => {
      checkedAt = Date.now();
      const found = await findLatest();
      if (!gone) setState(found);
    };
    const onReturn = () => {
      if (document.visibilityState === 'visible' && Date.now() - checkedAt > RECHECK_AFTER) void check();
    };
    void check();
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, []);
  return state;
}
