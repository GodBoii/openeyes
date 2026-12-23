// Test-only helper: decodes pictures with desktop Java, which the Android compile classpath hides.
plugins { `java-library` }
java { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
