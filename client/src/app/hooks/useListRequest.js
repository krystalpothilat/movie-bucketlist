import { useState } from 'react';
import { ApiFetch } from '../utils/ApiFetch';
import { getErrorMessage } from '../utils/getErrorMessage';

// Sends requests about one list, and keeps track of progress and errors
const useListRequest = (listId) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Returns the reply, or null when it failed
  const send = async (path, options, fallback) => {
    setBusy(true);
    setError('');
    try {
      const res = await ApiFetch(`/api/lists/${listId}/${path}`, options);
      if (res.ok) return await res.json();
      setError(await getErrorMessage(res, fallback));
    } catch (err) {
      console.error('Error in a list request:', err);
      setError(fallback);
    } finally {
      setBusy(false);
    }
    return null;
  };

  return { busy, error, setError, send };
};

export default useListRequest;
