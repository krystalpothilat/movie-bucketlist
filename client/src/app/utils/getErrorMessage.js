// 4xx responses carry a message meant for the user; 5xx ones do not
export const getErrorMessage = async (response, fallback) =>
  response.status < 500 ? (await response.text()) || fallback : fallback;
