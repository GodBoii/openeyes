# Both libraries are called from native code by name.
-keep class ai.onnxruntime.** { *; }
-keep class com.dokar.quickjs.** { *; }
-dontwarn com.google.protobuf.**
