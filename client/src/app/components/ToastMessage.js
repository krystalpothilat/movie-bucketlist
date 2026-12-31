import React, { useEffect, useState } from 'react';
import '../../styles/ToastMessage.css';

export const TOAST_MESSAGES = {
  saved: 'Wheel saved successfully',
  updated: 'Wheel updated successfully',
  deleted: 'Wheel deleted successfully',
  draft_deleted: 'Draft deleted',
  no_movies: 'Add at least one movie first',
  save_failed: 'Could not save wheel. Try again.',
  delete_failed: 'Could not delete wheel. Try again.',
};

const ToastMessage = ({ action = {} }) => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!action?.type) return;

    const msg = TOAST_MESSAGES[action.type];
    if (!msg) return;

    setMessage(msg);
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [action]); // a new action object shows the toast again

  if (!visible) return null;

  return (
    <div className="toast-message" role="status">
      {message}
    </div>
  );
};

export default ToastMessage;
