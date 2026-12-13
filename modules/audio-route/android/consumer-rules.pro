# Keep local Expo AudioRoute native module classes from being stripped by R8 in release APKs
-keep class expo.modules.audioroute.** { *; }
