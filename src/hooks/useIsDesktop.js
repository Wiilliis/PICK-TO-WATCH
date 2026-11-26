// Pick to Watch – responzívny hook pre web.
// Vracia true, keď je šírka okna >= 768 px (desktope rozloženie),
// inac false (kompaktné mobilné rozloženie). Sleduje aj zmenu veľkosti okna.
import { useEffect, useState } from 'react';
import { Dimensions } from 'react-native';

export const DESKTOP_MIN_WIDTH = 768;

export default function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => Dimensions.get('window').width >= DESKTOP_MIN_WIDTH
  );

  useEffect(() => {
    const update = ({ window }) =>
      setIsDesktop(window.width >= DESKTOP_MIN_WIDTH);
    const subscription = Dimensions.addEventListener('change', update);
    return () => subscription.remove();
  }, []);

  return isDesktop;
}
