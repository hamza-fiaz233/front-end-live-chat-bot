import { memo } from 'react';
import PropTypes from 'prop-types';
import { avatarColor, getInitials } from '../utils/format.js';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-sm',
};

function Avatar({ name, size = 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} ${avatarColor(name)} inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white shadow-sm`}
    >
      {getInitials(name)}
    </span>
  );
}

Avatar.propTypes = {
  name: PropTypes.string.isRequired,
  size: PropTypes.oneOf(['sm', 'md']),
};

export default memo(Avatar);
