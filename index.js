/*
 * Finance OS application bootstrap.
 *
 * Background tasks must be defined before Expo Router mounts
 * the React application. The native TaskService may wake the
 * application without mounting the normal UI first.
 */

import "./lib/background";
import "expo-router/entry";
