import java.util.Base64

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

val repo = rootDir.parentFile
val signingNames = listOf("ANDROID_KEYSTORE_BASE64", "ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD")
val signing = signingNames.associateWith { System.getenv(it).orEmpty() }

android {
    namespace = "org.openeyes.app"
    compileSdk = 36
    defaultConfig {
        applicationId = "org.openeyes.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 900
        versionName = "0.9.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
    }
    signingConfigs {
        // Only exists when all four secrets are present. A release build without
        // them stays unsigned; it is never signed with a debug key.
        if (signing.values.all { it.isNotBlank() }) create("release") {
            val store = layout.buildDirectory.file("signing/release.keystore").get().asFile
            store.parentFile.mkdirs()
            store.writeBytes(Base64.getMimeDecoder().decode(signing.getValue("ANDROID_KEYSTORE_BASE64")))
            storeFile = store
            storePassword = signing.getValue("ANDROID_KEYSTORE_PASSWORD")
            keyAlias = signing.getValue("ANDROID_KEY_ALIAS")
            keyPassword = signing.getValue("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    buildFeatures { compose = true; buildConfig = true }
    androidResources { noCompress += "onnx" }
    packaging {
        jniLibs.useLegacyPackaging = true // smaller download; models dominate the size anyway
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
    lint { abortOnError = true; warningsAsErrors = false; disable += listOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi") }
    testOptions { unitTests { isIncludeAndroidResources = true; all { it.maxHeapSize = "3g"; it.systemProperty("repo", repo.path); it.systemProperty("robolectric.graphicsMode", "NATIVE"); it.systemProperty("robolectric.offline", "true"); it.systemProperty("robolectric.dependency.dir", layout.buildDirectory.dir("robolectric").get().asFile.path); it.dependsOn("robolectricSdk"); it.testLogging { showStandardStreams = true; exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL } } } }
}
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

// The website and the app share one core and one set of models. They are copied
// into the APK at build time and never duplicated in git.
abstract class SharedAssets : DefaultTask() {
    @get:InputDirectory @get:PathSensitive(PathSensitivity.RELATIVE) abstract val web: DirectoryProperty
    @get:OutputDirectory abstract val out: DirectoryProperty
    @TaskAction fun run() {
        val o = out.get().asFile; o.deleteRecursively()
        web.get().dir("core").asFile.copyRecursively(o.resolve("core"))
        web.get().dir("licenses").asFile.copyRecursively(o.resolve("licenses"))
        web.get().dir("models").asFile.listFiles { f -> f.extension == "onnx" }.orEmpty().forEach { it.copyTo(o.resolve("models/${it.name}")) }
    }
}
val sharedAssets = tasks.register<SharedAssets>("sharedAssets") { web.set(repo.resolve("web")) }
abstract class TestImages : DefaultTask() {
    @get:InputDirectory @get:PathSensitive(PathSensitivity.RELATIVE) abstract val data: DirectoryProperty
    @get:OutputDirectory abstract val out: DirectoryProperty
    @TaskAction fun run() { val o = out.get().asFile; o.deleteRecursively(); data.get().asFile.copyRecursively(o.resolve("testdata")) }
}
val testImages = tasks.register<TestImages>("testImages") { data.set(repo.resolve("testdata")) }
androidComponents {
    onVariants { v ->
        v.sources.assets?.addGeneratedSourceDirectory(sharedAssets, SharedAssets::out)
        v.androidTest?.sources?.assets?.addGeneratedSourceDirectory(testImages, TestImages::out)
    }
}

val ort = "1.31.1"
val quickjs = "1.1.4"
// Robolectric's Android image comes through Gradle, so it is cached and retried like everything else.
val robolectricImage: Configuration by configurations.creating { isTransitive = false }
tasks.register<Copy>("robolectricSdk") { from(robolectricImage); into(layout.buildDirectory.dir("robolectric")) }

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.12.01"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.10.0")
    val camerax = "1.5.3"
    implementation("androidx.camera:camera-camera2:$camerax")
    implementation("androidx.camera:camera-lifecycle:$camerax")
    implementation("androidx.camera:camera-view:$camerax")
    implementation("com.microsoft.onnxruntime:onnxruntime-android:$ort")
    implementation("io.github.dokar3:quickjs-kt:$quickjs")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")

    testImplementation(project(":testpictures"))
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    testImplementation("com.microsoft.onnxruntime:onnxruntime:$ort")
    testImplementation("io.github.dokar3:quickjs-kt-jvm:$quickjs")
    testImplementation("org.robolectric:robolectric:4.16")
    robolectricImage("org.robolectric:android-all-instrumented:14-robolectric-10818077-i7")
    testImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    androidTestImplementation(platform("androidx.compose:compose-bom:2025.12.01"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test:rules:1.7.0")
}
// Host tests need the desktop builds of the two native libraries.
configurations.matching { it.name.endsWith("UnitTestRuntimeClasspath") }.configureEach {
    exclude(group = "com.microsoft.onnxruntime", module = "onnxruntime-android")
    exclude(group = "io.github.dokar3", module = "quickjs-kt-android")
}
