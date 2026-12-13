import { memo } from 'react';
import PropTypes from 'prop-types';
import Avatar from './Avatar.jsx';

function OnlineUsers({ users, currentClientId }) {
  return (
    <section aria-labelledby="online-users-heading" className="flex h-full flex-col">
      <h2
        id="online-users-heading"
        className="flex items-center gap-2 px-4 pt-4 pb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400"
      >
        Online
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
          {users.length}
        </span>
      </h2>
      <ul className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {users.map((user) => (
          <li
            key={user.id}
            className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800/70"
          >
            <span className="relative">
              <Avatar name={user.username} size="sm" />
              <span
                className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900"
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0 truncate">
              {user.username}
              {user.id === currentClientId && (
                <span className="text-slate-500 dark:text-slate-400"> (you)</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="px-4 pb-4 text-[11px] text-slate-500 dark:text-slate-400">
        Active in the last 30 seconds
      </p>
    </section>
  );
}

OnlineUsers.propTypes = {
  users: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string.isRequired, username: PropTypes.string.isRequired }),
  ).isRequired,
  currentClientId: PropTypes.string.isRequired,
};

export default memo(OnlineUsers);
