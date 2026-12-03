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

val webAssets = layout.buildDirectory.dir("generated/webAssets")
val copyWebAssets = tasks.register<Copy>("copyWebAssets") {
    val repoRoot = rootProject.projectDir.parentFile
    from(repoRoot) {
        include("index.html")
        include("manifest.webmanifest")
        include("css/**")
        include("js/**")
        include("fonts/**")
        include("icons/**")
        exclude("**/*.test.js")
        exclude("android/**")
        exclude("content/**")
    }
    into(webAssets.map { it.dir("www") })
}

android.sourceSets.getByName("main").assets.srcDir(webAssets)
tasks.matching { it.name.startsWith("merge") && it.name.endsWith("Assets") }.configureEach {
    dependsOn(copyWebAssets)
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.core:core-ktx:1.13.1")
}
