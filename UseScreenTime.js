// hooks/useScreenTime.js
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useContext } from 'react';
import { AuthContext } from '../store/auth-context';
import { insertSession } from '../store/SqliteHelper';

/**
 * Tracks how long the current screen is visible (focus ➜ blur)
 * and stores the result via `insertSession`.
 *
 * @param {string}  eventName – e.g. "settings_screen_view"
 * @param {object}  payload   – extra fields to store (optional)
 * @param {boolean} enabled   – toggle tracking on/off (default: true)
 */
export const useScreenTime = (eventName, payload = {}, enabled = true) => {
    const { sessionId } = useContext(AuthContext);

    useFocusEffect(
        useCallback(() => {
            if (!enabled) return;

            // ------ start timer ------
            const start = Date.now();

            // ------ cleanup on blur ------
            return () => {
                const seconds = (Date.now() - start) / 1000;
                // console.log(
                //   `Screen time for ${eventName}: ${seconds} seconds`,
                // );
                insertSession(
                    sessionId,
                    eventName,
                    new Date().toISOString(),
                    JSON.stringify({ screenTime: seconds, ...payload }),
                );
            };
        }, []),
    );
}; 