import {SectionNav} from '../components/SectionNav';

import React from 'react';
import { motion } from 'framer-motion';
import { UniversalHeader } from '../components/UniversalHeader';
import { Link } from 'react-router-dom';
import { AvatarPreview } from '../components/avatar/AvatarPreview';
import { AvatarCreationMethods } from '../components/avatar/AvatarCreationMethods';
import { AvatarCustomization } from '../components/avatar/AvatarCustomization';
import { AvatarStage } from '../components/avatar/AvatarStage';

export default function Avatar() {
  return (
    <React.Fragment>
      <div className="min-h-screen bg-background">
        <UniversalHeader />
        
        <div className="pt-20 p-6">
          <div className="max-w-7xl mx-auto space-y-4"><SectionNav kind="me"/>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Avatar System</p>
              <h1 className="text-4xl font-bold mb-2">Avatar Creation Studio</h1>
              <p className="text-muted-foreground">Choose your character, try its movements and set your portrait. Name, colours and starting path are saved in Higher Self.</p>
              <div className="mt-3 flex flex-wrap gap-4"><Link className="underline" to="/higher-self">Edit your Higher Self</Link><Link className="underline" to="/portal">Next: enter a community</Link></div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mb-8">
              <AvatarStage />
            </motion.div>

            <h2 className="text-2xl font-semibold">Portrait</h2>

            {/* Avatar Creation Methods */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8"
            >
              <AvatarCreationMethods />
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Avatar Preview */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-1"
              >
                <AvatarPreview />
              </motion.div>

              {/* Avatar Customization */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="lg:col-span-2"
              >
                <AvatarCustomization />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );
}
