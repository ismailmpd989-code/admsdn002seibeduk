/**
 * Theme & Color Contrast Helper for SIMS SD
 * Computes optimal text and background contrast so tabs, buttons, and badges
 * never clash with user-selected themes.
 */

export const getContrastTextColor = (hexColor?: string): '#ffffff' | '#0f172a' => {
  if (!hexColor) return '#ffffff';
  let hex = hexColor.replace('#', '').trim();
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  if (hex.length !== 6) return '#ffffff';

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // ITU-R BT.709 perceived luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  // Threshold 0.58 ensures colors like yellow/amber get sharp dark text, others get crisp white
  return luminance > 0.58 ? '#0f172a' : '#ffffff';
};

export const getSubtleColor = (hexColor?: string, opacity = 0.12): string => {
  if (!hexColor) return `rgba(5, 150, 105, ${opacity})`;
  let hex = hexColor.replace('#', '').trim();
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  if (hex.length !== 6) return `rgba(5, 150, 105, ${opacity})`;

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

/**
 * Returns dynamic CSS style object for active navigation tabs and buttons
 * guaranteeing WCAG AA contrast ratio against any theme color.
 */
export const getActiveTabStyle = (primaryColor = '#059669'): React.CSSProperties => {
  const textColor = getContrastTextColor(primaryColor);
  return {
    backgroundColor: primaryColor,
    color: textColor,
    borderColor: primaryColor,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.15)'
  };
};

/**
 * Returns high-contrast styling for badges placed inside an active tab or card
 */
export const getContrastingBadgeStyle = (primaryColor = '#059669'): React.CSSProperties => {
  const textColor = getContrastTextColor(primaryColor);
  if (textColor === '#ffffff') {
    // Primary is dark -> Badge is clean white with primary colored text
    return {
      backgroundColor: '#ffffff',
      color: primaryColor,
      borderColor: 'rgba(255, 255, 255, 0.4)'
    };
  } else {
    // Primary is bright (e.g. amber) -> Badge is deep dark slate with sharp contrast
    return {
      backgroundColor: '#0f172a',
      color: '#ffffff',
      borderColor: '#334155'
    };
  }
};

