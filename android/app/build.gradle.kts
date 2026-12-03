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
        val launchUrl = (project.findProperty("englishquest.url") as String?)
            ?: "http://10.0.2.2:8080/?source=twa"
        resValue("string", "launch_url", launchUrl)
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

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.5.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.core:core-ktx:1.13.1")
}
