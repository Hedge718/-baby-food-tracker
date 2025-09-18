import { useState, useCallback } from 'react';
import { useSwipeable } from 'react-swipeable';

const PULL_DISTANCE = 75; // pixels

export const usePullToRefresh = (onRefresh) => {
  const [pulling, setPulling] = useState(false);
  const [distance, setDistance] = useState(0);

  const onSwiping = ({ dir, deltaY }) => {
    if (dir === 'Down' && window.scrollY <= 0) {
      setPulling(true);
      setDistance(deltaY);
    }
  };

  const onSwipedDown = ({ deltaY }) => {
    if (window.scrollY <= 0 && deltaY > PULL_DISTANCE) {
      onRefresh();
    }
    setPulling(false);
    setDistance(0);
  };

  const onSwipedUp = () => {
    setPulling(false);
    setDistance(0);
  }

  const handlers = useSwipeable({
    onSwiping,
    onSwipedDown,
    onSwipedUp,
    preventScrollOnSwipe: true,
    trackMouse: true, // for testing on desktop
  });

  const style = {
    transform: `translateY(${Math.min(distance, PULL_DISTANCE * 1.5)}px)`,
    transition: pulling ? 'none' : 'transform 0.3s',
    paddingTop: 'env(safe-area-inset-top)',
  };

  const indicatorStyle = {
    opacity: Math.min(distance / PULL_DISTANCE, 1),
    transform: `translateY(${Math.min(distance, PULL_DISTANCE)}px) rotate(${Math.min(distance * 2, 360)}deg)`,
  }

  return { handlers, style, indicatorStyle, isRefreshing: distance > PULL_DISTANCE };
};
