plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.englishquest.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.englishquest.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        create("quest") {
            storeFile = file("englishquest.jks")
            storePassword = "englishquest"
            keyAlias = "englishquest"
            keyPassword = "englishquest"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("quest")
        }
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("quest")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

// The app UI is copied into the APK. Register it as a generated asset directory so
// packaging and lint both wait for the copy, instead of reading the folder too early.
val copyWebAssets = tasks.register<Copy>("copyWebAssets") {
    val repoRoot = rootProject.projectDir.parentFile
    into(layout.buildDirectory.dir("generated/webAssets"))
    from(repoRoot) {
        into("www")
        include("index.html")
        include("manifest.webmanifest")
        include("css/**")
        include("js/**")
        include("fonts/**")
        include("icons/**")
        exclude("**/*.test.js")
    }
}

androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(copyWebAssets, Copy::getDestinationDirectory)
    }
}

tasks.matching { it.name.startsWith("lint") }.configureEach {
    dependsOn(copyWebAssets)
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
}
